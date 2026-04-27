/**
 * Run Executor
 * Executes ARAMIS ML pipelines
 */

import { execFile, spawn } from 'child_process';
import { mkdir, writeFile, rm, stat as fsStat, readFile } from 'fs/promises';
import { join, resolve, dirname, relative } from 'path';
import { promisify } from 'util';
import { pipeline } from 'stream/promises';
import { createWriteStream } from 'fs';
import { getWorkerEnv } from '@aramis/config';
import { isLowerBetterMetric } from '@aramis/shared';
import { generateConfig, Run } from './config-generator';
import { logRunEvent, registerArtifact, updateRunProgress, estimateRun, recordRunHistory, submitMetrics } from '../services/api-client';
import { parseAramixOutput, scanOutputDir } from './output-parser';

const execFileAsync = promisify(execFile);
function workerHeaders(includeContentType: boolean = false): Record<string, string> {
  const headers: Record<string, string> = {
    'x-aramis-worker-token': getWorkerEnv().WORKER_API_TOKEN,
  };
  if (includeContentType) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
}

// ARAMIS audit log phases in order
const ARAMIS_PHASES = [
  'CSV_PARSE',
  'DEDUP',
  'SPLIT',
  'PREFILTER_PHASE',
  'CANDIDATE_GEN',
  'PHASE1_SCREENING',
  'PHASE2_CONFIRMATION',
  'PHASE3_FINAL',
  'PHASE4_SUBMISSION',
];

export interface ExecutionResult {
  success: boolean;
  message?: string;
  duration_ms?: number;
}

/**
 * Fetch run configuration from API
 */
async function fetchRunConfig(apiBaseUrl: string, runId: string): Promise<Run> {
  try {
    const response = await fetch(`${apiBaseUrl}/runs/detail/${runId}`, {
      method: 'GET',
      headers: workerHeaders(true),
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to fetch run configuration: ${message}`);
  }
}

/**
 * Validate ARAMIS binary exists and is executable
 */
async function validateAramixBinary(binaryPath: string): Promise<void> {
  try {
    const result = await execFileAsync(binaryPath, ['--version'], {
      timeout: 5000,
    });
    console.log(`ARAMIS version: ${result.stdout}`);
  } catch (error) {
    throw new Error(`ARAMIS binary validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Download dataset from API to local file
 */
async function downloadDataset(apiBaseUrl: string, datasetId: string, outputPath: string): Promise<void> {
  try {
    await mkdir(dirname(outputPath), { recursive: true });

    const response = await fetch(`${apiBaseUrl}/datasets/${datasetId}/download`, {
      headers: workerHeaders(),
    });
    if (!response.ok) {
      throw new Error(`Dataset download failed: ${response.status}`);
    }

    const writeStream = createWriteStream(outputPath);
    if (response.body) {
      await pipeline(response.body as any, writeStream);
    }

    console.log(`Downloaded dataset to: ${outputPath}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to download dataset: ${message}`);
  }
}

/**
 * Tracks audit log state between polling iterations
 */
interface AuditMonitorState {
  lastLineCount: number;
  phaseDurations: Record<string, number>;
  phaseStartTimes: Record<string, number>;
  startedPhases: Set<string>;
  completedPhases: Set<string>;
  stop: () => void;
}

/**
 * Monitor audit log for STARTED and COMPLETE phase events.
 * Returns a handle with accumulated phase durations.
 */
function startAuditMonitor(
  auditPath: string,
  runId: string,
  apiBaseUrl: string,
  intervalMs: number = 500
): AuditMonitorState {
  const state: AuditMonitorState = {
    lastLineCount: 0,
    phaseDurations: {},
    phaseStartTimes: {},
    startedPhases: new Set(),
    completedPhases: new Set(),
    stop: () => {},
  };

  const checkInterval = setInterval(async () => {
    try {
      if (!(await fsStat(auditPath).catch(() => null))) {
        return;
      }

      const content = await readFile(auditPath, 'utf-8');
      const lines = content.split('\n').filter((l) => l.trim());

      if (lines.length === state.lastLineCount) {
        return;
      }

      const newLines = lines.slice(state.lastLineCount);
      state.lastLineCount = lines.length;

      for (const line of newLines) {
        // Format: ISO8601|run_id|STEP_NAME|STATUS|detail
        const parts = line.split('|');
        if (parts.length < 4) continue;

        const stepName = parts[2];
        const status = parts[3];

        if (!ARAMIS_PHASES.includes(stepName)) continue;

        const isStart = status === 'STARTED' || status === 'RUNNING';
        const isEnd = status === 'COMPLETE' || status === 'OK' || status === 'SUCCESS' || status === 'COMPLETED';

        if (isStart) {
          if (state.startedPhases.has(stepName)) continue; // dedupe
          state.startedPhases.add(stepName);
          state.phaseStartTimes[stepName] = Date.now();
          console.log(`Phase STARTED: ${stepName}`);
          await updateRunProgress(apiBaseUrl, runId, {
            phase_started: stepName,
            current_phase: stepName,
          }).catch((err) => console.warn('Failed to push phase_started:', err));
        } else if (isEnd) {
          if (state.completedPhases.has(stepName)) continue; // dedupe duplicate COMPLETE
          // Synthesize a STARTED if ARAMIS only emits COMPLETE events for this phase,
          // so the API's run_steps UPDATE (which requires a 'running' row) can match.
          if (!state.startedPhases.has(stepName)) {
            state.startedPhases.add(stepName);
            state.phaseStartTimes[stepName] = Date.now();
            await updateRunProgress(apiBaseUrl, runId, {
              phase_started: stepName,
              current_phase: stepName,
            }).catch((err) => console.warn('Failed to push synthesized phase_started:', err));
          }
          state.completedPhases.add(stepName);
          const start = state.phaseStartTimes[stepName];
          if (start) {
            state.phaseDurations[stepName] = Date.now() - start;
          }
          console.log(`Phase COMPLETE: ${stepName} (${state.phaseDurations[stepName] || '?'}ms)`);
          await updateRunProgress(apiBaseUrl, runId, {
            phase_completed: stepName,
          }).catch((err) => console.warn('Failed to push phase_completed:', err));
        }
      }
    } catch (err) {
      // Silent fail on transient read errors
    }
  }, intervalMs);

  state.stop = () => clearInterval(checkInterval);
  return state;
}

/**
 * Count rows in a CSV file (excluding header)
 */
async function countCsvRowsAndCols(csvPath: string): Promise<{ rows: number; cols: number }> {
  try {
    const content = await readFile(csvPath, 'utf-8');
    const lines = content.split('\n').filter((l) => l.trim());
    if (lines.length === 0) return { rows: 0, cols: 0 };
    const header = lines[0];
    const cols = header.split(',').length;
    const rows = Math.max(0, lines.length - 1);
    return { rows, cols };
  } catch {
    return { rows: 0, cols: 0 };
  }
}

/**
 * Read the target column from the CSV and return its mean and std.
 * Used by mock mode to generate metric values at the correct scale.
 */
async function readTargetColumnStats(
  csvPath: string,
  targetColumn: string
): Promise<{ mean: number; std: number } | null> {
  try {
    const content = await readFile(csvPath, 'utf-8');
    const lines = content.split('\n').filter((l) => l.trim());
    if (lines.length < 2) return null;

    const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
    const colIdx = headers.indexOf(targetColumn);
    if (colIdx === -1) return null;

    const values: number[] = [];
    for (let i = 1; i < Math.min(lines.length, 1001); i++) {
      const parts = lines[i].split(',');
      const raw = (parts[colIdx] ?? '').trim().replace(/^"|"$/g, '');
      const v = parseFloat(raw);
      if (!isNaN(v) && isFinite(v)) values.push(v);
    }
    if (values.length < 5) return null;

    const mean = values.reduce((s, v) => s + v, 0) / values.length;
    const variance = values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length;
    return { mean, std: Math.sqrt(variance) };
  } catch {
    return null;
  }
}

/**
 * Sentinel error thrown when an ARAMIS run is killed via cancellation.
 */
export class RunCancelledError extends Error {
  constructor(message = 'Run was cancelled') {
    super(message);
    this.name = 'RunCancelledError';
  }
}

interface AramisHandle {
  promise: Promise<{ stdout: string; stderr: string }>;
  kill: (reason?: 'cancelled' | 'timeout') => void;
}

/**
 * Execute ARAMIS binary with config and stream progress.
 * Returns both the result promise and a kill() handle so callers can cancel mid-run.
 */
function executeAramis(
  aramiBinaryPath: string,
  configPath: string,
  auditPath: string,
  validateOnly: boolean = false
): AramisHandle {
  const args = ['--config', configPath];
  if (validateOnly) {
    args.push('--validate-config');
  }

  console.log(`Executing ARAMIS: ${aramiBinaryPath} ${args.join(' ')}`);

  // Do NOT use shell:true — cmd.exe mangles paths with spaces. Spawn the
  // executable directly instead.
  const child = spawn(aramiBinaryPath, args, { shell: false });
  let stdout = '';
  let stderr = '';
  let killReason: 'cancelled' | 'timeout' | null = null;

  child.stdout?.on('data', (data) => {
    stdout += data.toString();
  });

  child.stderr?.on('data', (data) => {
    stderr += data.toString();
  });

  const promise = new Promise<{ stdout: string; stderr: string }>((resolve, reject) => {
    child.on('close', (code) => {
      if (killReason === 'cancelled') {
        reject(new RunCancelledError());
        return;
      }
      if (killReason === 'timeout') {
        reject(new Error('ARAMIS execution timeout'));
        return;
      }
      if (code === 0) {
        resolve({ stdout, stderr });
      } else {
        reject(new Error(`ARAMIS execution failed with code ${code}\nstderr: ${stderr}`));
      }
    });

    child.on('error', (err) => {
      reject(new Error(`ARAMIS execution error: ${err.message}`));
    });

    // Timeout after 24 hours for regular execution, 5 seconds for validation
    const timeoutMs = validateOnly ? 5000 : 24 * 60 * 60 * 1000;
    const timeoutHandle = setTimeout(() => {
      killReason = 'timeout';
      child.kill('SIGKILL');
    }, timeoutMs);

    child.on('close', () => clearTimeout(timeoutHandle));
  });

  const kill = (reason: 'cancelled' | 'timeout' = 'cancelled') => {
    if (killReason) return;
    killReason = reason;
    console.log(`Killing ARAMIS process (reason=${reason})`);
    try {
      child.kill('SIGKILL');
    } catch (err) {
      console.warn('Failed to kill ARAMIS process:', err);
    }
  };

  return { promise, kill };
}

/**
 * Poll API for run status and invoke onCancel() if the run transitions to CANCELLED.
 * Returns a stop() handle.
 */
function startCancellationWatcher(
  apiBaseUrl: string,
  runId: string,
  onCancel: () => void,
  intervalMs: number = 2000
): () => void {
  let stopped = false;

  const interval = setInterval(async () => {
    if (stopped) return;
    try {
      const response = await fetch(`${apiBaseUrl}/runs/detail/${runId}`, {
        headers: workerHeaders(),
      });
      if (!response.ok) return;
      const data = await response.json();
      if (data.status === 'CANCELLED') {
        stopped = true;
        clearInterval(interval);
        onCancel();
      }
    } catch {
      // Silent: transient network errors should not stop the watcher
    }
  }, intervalMs);

  return () => {
    stopped = true;
    clearInterval(interval);
  };
}

/**
 * Execute an ARAMIS run
 */
export async function executeRun(runId: string): Promise<ExecutionResult> {
  const env = getWorkerEnv();
  const apiBaseUrl = process.env.API_BASE_URL || 'http://localhost:3001';
  const startTime = Date.now();

  const workDir = join(env.RUN_WORKDIR, runId);

  try {
    await logRunEvent(apiBaseUrl, runId, 'execution_started', `Beginning ARAMIS execution for run ${runId}`);

    // Fetch run configuration
    console.log(`Fetching run configuration for ${runId}...`);
    const runConfig = await fetchRunConfig(apiBaseUrl, runId);
    await logRunEvent(apiBaseUrl, runId, 'config_loaded', 'Run configuration loaded successfully');

    // Create work directory with proper permissions
    await mkdir(workDir, { recursive: true });
    console.log(`Created work directory: ${workDir}`);

    // Generate ARAMIS config
    const outputDir = join(workDir, 'output');
    await mkdir(outputDir, { recursive: true });

    // Download datasets from API
    const trainCsvPath = join(workDir, 'train.csv');
    const testCsvPath = runConfig.testDatasetId ? join(workDir, 'test.csv') : null;

    console.log('Downloading datasets...');
    await downloadDataset(apiBaseUrl, runConfig.trainDatasetId, trainCsvPath);
    if (runConfig.testDatasetId && testCsvPath) {
      await downloadDataset(apiBaseUrl, runConfig.testDatasetId, testCsvPath);
    }
    await logRunEvent(apiBaseUrl, runId, 'datasets_downloaded', 'Datasets downloaded successfully');

    // Compute dataset dimensions and request initial ETA
    const { rows: datasetRows, cols: datasetCols } = await countCsvRowsAndCols(trainCsvPath);
    console.log(`Dataset: ${datasetRows} rows × ${datasetCols} cols — requesting ETA estimate`);
    await estimateRun(apiBaseUrl, runId, {
      row_count: datasetRows,
      column_count: datasetCols,
      task_type: runConfig.taskType,
      metric: runConfig.metric,
      model_families: runConfig.modelFamilies,
    });

    const tomlConfig = generateConfig(runConfig, trainCsvPath, testCsvPath, outputDir);
    const configPath = join(workDir, 'config.toml');

    await writeFile(configPath, tomlConfig, 'utf-8');
    console.log(`Generated ARAMIS config at: ${configPath}`);
    await logRunEvent(apiBaseUrl, runId, 'config_generated', 'ARAMIS configuration generated');

    // Check if ARAMIS binary exists
    let binaryExists = false;
    if (env.ARAMIS_BINARY_PATH) {
      try {
        await fsStat(env.ARAMIS_BINARY_PATH);
        binaryExists = true;
      } catch {
        binaryExists = false;
      }
    }

    // If binary doesn't exist, run in mock mode
    if (!binaryExists) {
      console.log('ARAMIS binary not found - running in mock mode');
      await logRunEvent(apiBaseUrl, runId, 'mock_mode', 'Binary not found — running in mock mode');

      const lowerIsBetter = isLowerBetterMetric(runConfig.metric);
      const metricLower = runConfig.metric.toLowerCase();

      // For RMSE/MAE, try to derive a score from the actual target distribution.
      // This makes mock scores realistic in the target's unit (e.g. $25 000 for house prices).
      let mockBestScore: number;
      const targetStats = await readTargetColumnStats(trainCsvPath, runConfig.targetColumn);

      if ((metricLower === 'rmse' || metricLower === 'mae') && targetStats) {
        // Good model: error ~ 15–30% of std. MAE is typically 75–85% of RMSE.
        const errorFraction = metricLower === 'mae'
          ? 0.12 + Math.random() * 0.12   // 12–24% of std
          : 0.16 + Math.random() * 0.14;  // 16–30% of std
        mockBestScore = parseFloat((targetStats.std * errorFraction).toFixed(2));
      } else if (metricLower === 'smape') {
        // SMAPE is a percentage: realistic range 8–18%
        mockBestScore = parseFloat((8 + Math.random() * 10).toFixed(4));
      } else if (metricLower === 'rmsle') {
        // Log-scale: realistic range 0.08–0.22
        mockBestScore = parseFloat((0.08 + Math.random() * 0.14).toFixed(4));
      } else if (lowerIsBetter) {
        mockBestScore = parseFloat((0.08 + Math.random() * 0.14).toFixed(4));
      } else {
        // Higher-is-better (AUC, accuracy, F1, R²): 0.82–0.95
        mockBestScore = parseFloat((0.82 + Math.random() * 0.13).toFixed(4));
      }

      const mockOutput = {
        best_score: mockBestScore,
        total_duration_ms: 5000,
        artifacts: [],
        phase_durations: {},
        logs: 'Mock execution completed',
      };

      const mockOutputStr = JSON.stringify(mockOutput);
      const parsedOutput = parseAramixOutput(mockOutputStr);

      const duration = Date.now() - startTime;
      await logRunEvent(apiBaseUrl, runId, 'execution_completed', `Mock execution completed in ${duration}ms`);

      const isRegression = runConfig.taskType === 'regression';

      // Synthetic feature importance — task-type-aware model names
      const mockFeatureNames = [
        'age', 'income', 'credit_score', 'debt_ratio', 'num_accounts',
        'payment_history', 'loan_amount', 'employment_years', 'monthly_balance', 'num_inquiries',
        'utilization_rate', 'num_late_payments', 'total_assets', 'savings_rate', 'region_encoded',
      ];
      const classificationModels = ['lasso_classifier', 'lgbm_classifier', 'xgb_classifier', 'rf_classifier'];
      const regressionModels = ['lasso', 'lgbm_regressor', 'xgb_regressor', 'rf_regressor'];
      const mockModelNames = isRegression ? regressionModels : classificationModels;

      const mockTopFeatures = mockFeatureNames.map((name, i) => {
        const delta = parseFloat((0.09 * Math.exp(-i * 0.22) + Math.random() * 0.005).toFixed(4));
        return {
          rank: i + 1,
          name,
          scenario: i % 3 === 0 ? 'ADD' : i % 3 === 1 ? 'TRANSFORM' : 'INTERACT',
          delta_cv: delta,
          model: mockModelNames[i % 4],
        };
      });

      // Synthetic training history — 20 iterations converging toward best_score.
      // For lower-is-better: scores decrease from ~1.8× best toward best.
      // For higher-is-better: scores increase from ~0.7× best toward best.
      // std is scaled proportionally so it's meaningful relative to score magnitude.
      const stdScale = mockOutput.best_score * 0.02; // 2% of best score as noise amplitude
      const mockTrainingHistory = Array.from({ length: 20 }, (_, i) => {
        const phase = i < 12 ? 'PHASE1_SCREENING' : 'PHASE2_CHAMPION';
        const progress = i / 19;
        const score = lowerIsBetter
          ? parseFloat((mockOutput.best_score * (1.8 - 0.8 * progress) + (Math.random() - 0.5) * stdScale).toFixed(4))
          : parseFloat((mockOutput.best_score * (0.7 + 0.3 * progress) + (Math.random() - 0.5) * stdScale).toFixed(4));
        const std = parseFloat((stdScale * (1.5 - progress * 0.8) + Math.random() * stdScale * 0.3).toFixed(4));
        return { iteration: i + 1, score, std, phase };
      });

      // Model scores: champion is best, others are worse.
      // For lower-is-better, "worse" means higher values.
      const sign = lowerIsBetter ? 1 : -1;
      const mockModelScores = {
        [mockModelNames[0]]: parseFloat((mockOutput.best_score + sign * Math.random() * 0.01).toFixed(4)),
        [mockModelNames[1]]: parseFloat((mockOutput.best_score + sign * (0.01 + Math.random() * 0.02)).toFixed(4)),
        [mockModelNames[2]]: parseFloat((mockOutput.best_score + sign * (0.03 + Math.random() * 0.02)).toFixed(4)),
        [mockModelNames[3]]: parseFloat((mockOutput.best_score + sign * (0.05 + Math.random() * 0.02)).toFixed(4)),
      };
      // Baseline is a naive model (mean predictor) — always worse than the champion.
      // For RMSE/MAE: baseline ≈ std of target (mean predictor error). For others: ratio of best.
      let mockBaselineScore: number;
      if ((metricLower === 'rmse' || metricLower === 'mae') && targetStats) {
        const baselineFraction = metricLower === 'mae' ? 0.7 : 1.0; // MAE of mean predictor ≈ 0.7×std
        mockBaselineScore = parseFloat((targetStats.std * baselineFraction * (1 + Math.random() * 0.05)).toFixed(2));
      } else {
        mockBaselineScore = lowerIsBetter
          ? parseFloat((mockOutput.best_score * (1.3 + Math.random() * 0.2)).toFixed(4))
          : parseFloat((mockOutput.best_score - 0.05 - Math.random() * 0.05).toFixed(4));
      }

      await submitMetrics(apiBaseUrl, runId, {
        best_score: mockOutput.best_score,
        baseline_score: mockBaselineScore,
        model_scores: mockModelScores,
        n_train: 8000,
        n_test: 2000,
        repro_seed: 42,
        top_features: mockTopFeatures,
        training_history: mockTrainingHistory,
        total_duration_ms: mockOutput.total_duration_ms,
        phase_durations: mockOutput.phase_durations,
      });

      // Cleanup work directory
      console.log('Cleaning up work directory...');
      await rm(workDir, { recursive: true, force: true });

      return {
        success: true,
        message: 'Mock execution completed successfully',
        duration_ms: duration,
      };
    }

    // Validate config (also implicitly validates the binary)
    console.log('Validating ARAMIS configuration...');
    const auditPath = join(outputDir, 'log', 'aramis_audit.txt');
    try {
      await executeAramis(env.ARAMIS_BINARY_PATH, configPath, auditPath, true).promise;
      await logRunEvent(apiBaseUrl, runId, 'config_validated', 'Configuration validation successful');
    } catch (validationError) {
      const message = validationError instanceof Error ? validationError.message : 'Configuration validation failed';
      await logRunEvent(apiBaseUrl, runId, 'config_invalid', `Config validation failed: ${message}`);
      throw validationError;
    }

    // Execute ARAMIS with progress monitoring
    console.log('Starting ARAMIS execution...');
    await logRunEvent(apiBaseUrl, runId, 'execution_running', 'ARAMIS pipeline execution in progress');

    // Start audit log monitoring in background (tracks phase STARTED/COMPLETE)
    const monitor = startAuditMonitor(auditPath, runId, apiBaseUrl, 500);

    // Spawn ARAMIS and get a handle so we can kill it on cancellation
    const handle = executeAramis(env.ARAMIS_BINARY_PATH, configPath, auditPath, false);

    // Poll the API: if the user cancels the run, kill the child process
    const stopCancelWatcher = startCancellationWatcher(
      apiBaseUrl,
      runId,
      () => handle.kill('cancelled'),
      2000
    );

    let result: { stdout: string; stderr: string };
    try {
      result = await handle.promise;
    } catch (err) {
      stopCancelWatcher();
      monitor.stop();
      if (err instanceof RunCancelledError) {
        await logRunEvent(apiBaseUrl, runId, 'execution_cancelled', 'Run was cancelled by user');
        console.log('Cleaning up work directory after cancellation...');
        await rm(workDir, { recursive: true, force: true }).catch(() => {});
        return {
          success: false,
          message: 'Run cancelled by user',
          duration_ms: Date.now() - startTime,
        };
      }
      throw err;
    }
    stopCancelWatcher();

    // Let the monitor drain the final lines before stopping
    await new Promise((resolve) => setTimeout(resolve, 1000));
    monitor.stop();

    // DIAGNOSTIC: dump the full output dir tree + audit log + stdout tail so we
    // can learn ARAMIS's real output format. Remove once parser is calibrated.
    try {
      const { readdir } = await import('fs/promises');
      const walk = async (dir: string, depth = 0): Promise<string[]> => {
        if (depth > 4) return [];
        const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
        const out: string[] = [];
        for (const e of entries) {
          const p = join(dir, e.name);
          out.push(`${'  '.repeat(depth)}${e.isDirectory() ? '[d]' : '   '} ${e.name}`);
          if (e.isDirectory()) out.push(...(await walk(p, depth + 1)));
        }
        return out;
      };
      const tree = await walk(outputDir);
      console.log('=== ARAMIS output dir tree ===');
      console.log(tree.join('\n'));

      if (await fsStat(auditPath).catch(() => null)) {
        const auditContent = await readFile(auditPath, 'utf-8');
        const auditLines = auditContent.split('\n').filter((l) => l.trim());
        console.log(`=== audit log (${auditLines.length} lines) ===`);
        console.log(auditLines.slice(0, 30).join('\n'));
        if (auditLines.length > 30) console.log(`... (+${auditLines.length - 30} more)`);
      } else {
        console.log(`=== audit log MISSING at ${auditPath} ===`);
      }

      const stdoutTail = result.stdout.split('\n').slice(-50).join('\n');
      console.log('=== stdout tail (last 50 lines) ===');
      console.log(stdoutTail);
      console.log('=== end diagnostics ===');
    } catch (diagErr) {
      console.warn('Diagnostic dump failed:', diagErr);
    }

    // Parse output: prefer filesystem scan over stdout regex. ARAMIS doesn't
    // consistently print "Best score: X" to stdout — the truth lives on disk.
    const scanned = await scanOutputDir(outputDir);
    const stdoutParsed = parseAramixOutput(result.stdout);
    const parsedOutput = {
      best_score: scanned.best_score ?? stdoutParsed.best_score,
      baseline_score: scanned.baseline_score ?? stdoutParsed.baseline_score,
      model_scores: scanned.model_scores ?? stdoutParsed.model_scores ?? null,
      model_stds: scanned.model_stds ?? null,
      n_train: scanned.n_train ?? null,
      n_test: scanned.n_test ?? null,
      repro_seed: scanned.repro_seed ?? null,
      top_features: scanned.top_features ?? null,
      holdout_score: scanned.holdout_score ?? null,
      phase2_confirmed_count: scanned.phase2_confirmed_count ?? null,
      phase2_rejected_count: scanned.phase2_rejected_count ?? null,
      failed_candidates_count: scanned.failed_candidates_count ?? null,
      diagnostics: scanned.diagnostics ?? null,
      total_duration_ms: scanned.total_duration_ms || stdoutParsed.total_duration_ms || (Date.now() - startTime),
      phase_durations:
        Object.keys(scanned.phase_durations).length > 0
          ? scanned.phase_durations
          : stdoutParsed.phase_durations,
      artifacts: scanned.artifacts,
      logs: stdoutParsed.logs,
    };
    console.log(
      `Parsed ARAMIS output: best_score=${parsedOutput.best_score}, duration=${parsedOutput.total_duration_ms}ms, artifacts=${parsedOutput.artifacts.length}`
    );

    // Log execution output line-by-line
    if (result.stdout) {
      const lines = result.stdout.split('\n');
      let logBuffer: string[] = [];
      for (const line of lines) {
        if (line.trim()) {
          logBuffer.push(line);
          // Log in batches to avoid too many API calls
          if (logBuffer.length >= 50) {
            await logRunEvent(apiBaseUrl, runId, 'execution_log', logBuffer.join('\n'));
            logBuffer = [];
          }
        }
      }
      if (logBuffer.length > 0) {
        await logRunEvent(apiBaseUrl, runId, 'execution_log', logBuffer.join('\n'));
      }
    }

    const duration = Date.now() - startTime;
    await logRunEvent(apiBaseUrl, runId, 'execution_completed', `ARAMIS execution completed in ${duration}ms`);

    // Persist actual phase durations to eta_history for future calibration
    await recordRunHistory(apiBaseUrl, runId, {
      row_count: datasetRows,
      column_count: datasetCols,
      task_type: runConfig.taskType,
      metric: runConfig.metric,
      model_families: runConfig.modelFamilies,
      actual_total_duration_ms: duration,
      phase_durations:
        Object.keys(parsedOutput.phase_durations).length > 0
          ? parsedOutput.phase_durations
          : monitor.phaseDurations,
    });

    // Persist best_score, baseline_score, model_scores, stds, and context to the runs table
    await submitMetrics(apiBaseUrl, runId, {
      best_score: parsedOutput.best_score,
      baseline_score: parsedOutput.baseline_score,
      model_scores: parsedOutput.model_scores ?? null,
      model_stds: parsedOutput.model_stds ?? null,
      n_train: parsedOutput.n_train ?? null,
      n_test: parsedOutput.n_test ?? null,
      repro_seed: parsedOutput.repro_seed ?? null,
      top_features: parsedOutput.top_features ?? null,
      holdout_score: parsedOutput.holdout_score ?? null,
      phase2_confirmed_count: parsedOutput.phase2_confirmed_count ?? null,
      phase2_rejected_count: parsedOutput.phase2_rejected_count ?? null,
      failed_candidates_count: parsedOutput.failed_candidates_count ?? null,
      diagnostics: parsedOutput.diagnostics ?? null,
      total_duration_ms: parsedOutput.total_duration_ms,
      phase_durations:
        Object.keys(parsedOutput.phase_durations).length > 0
          ? parsedOutput.phase_durations
          : monitor.phaseDurations,
    });

    // Register artifacts with relative storage keys rooted at RUN_WORKDIR.
    // Absolute paths as storage_key would bypass the API's path-traversal guard.
    const runWorkdir = getWorkerEnv().RUN_WORKDIR;
    console.log(`Registering ${parsedOutput.artifacts.length} artifacts...`);
    for (const artifact of parsedOutput.artifacts) {
      try {
        const storageKey = relative(runWorkdir, artifact.path);
        await registerArtifact(
          apiBaseUrl,
          runId,
          artifact.type,
          storageKey,
          artifact.contentType,
          artifact.size
        );
        console.log(`Registered artifact: ${artifact.type} ${storageKey} (${artifact.size} bytes)`);
      } catch (err) {
        console.warn(`Failed to register artifact ${artifact.type}:`, err);
      }
    }

    console.log(`Preserving work directory for artifact access: ${workDir}`);

    return {
      success: true,
      message: 'ARAMIS execution completed successfully',
      duration_ms: duration,
    };
  } catch (error) {
    const duration = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error(`Run ${runId} failed:`, error);

    try {
      await logRunEvent(apiBaseUrl, runId, 'execution_failed', `Execution failed: ${errorMessage}`);
    } catch (logError) {
      console.error('Failed to log error event:', logError);
    }

    // Cleanup on error
    try {
      console.log('Cleaning up after error...');
      await rm(workDir, { recursive: true, force: true });
    } catch (cleanupError) {
      console.error('Failed to cleanup work directory:', cleanupError);
    }

    return {
      success: false,
      message: errorMessage,
      duration_ms: duration,
    };
  }
}
