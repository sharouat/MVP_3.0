/**
 * Run Executor
 * Executes ARAMIS ML pipelines
 */

import { execFile } from 'child_process';
import { mkdir, writeFile, rm, stat } from 'fs/promises';
import { join, resolve } from 'path';
import { promisify } from 'util';
import { getWorkerEnv } from '@aramis/config';
import { generateConfig, Run } from './config-generator';
import { logRunEvent, registerArtifact } from '../services/api-client';
import { parseAramixOutput } from './output-parser';

const execFileAsync = promisify(execFile);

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
      headers: { 'Content-Type': 'application/json' },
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
 * Download dataset from URL to local file
 */
async function downloadDataset(url: string, outputPath: string): Promise<void> {
  // For now, assume datasets are already available locally
  // In a real implementation, fetch from S3/R2
  console.log(`Dataset available at: ${outputPath}`);
}

/**
 * Execute ARAMIS binary with config
 */
async function executeAramis(aramiBinaryPath: string, configPath: string): Promise<string> {
  try {
    console.log(`Executing ARAMIS: ${aramiBinaryPath} --config ${configPath}`);

    const { stdout, stderr } = await execFileAsync(aramiBinaryPath, ['--config', configPath], {
      maxBuffer: 10 * 1024 * 1024, // 10MB buffer for large outputs
      timeout: 24 * 60 * 60 * 1000, // 24 hour timeout
    });

    if (stderr) {
      console.error(`ARAMIS stderr: ${stderr}`);
    }

    return stdout;
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`ARAMIS execution failed: ${error.message}`);
    }
    throw error;
  }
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
    // Log execution start
    await logRunEvent(apiBaseUrl, runId, 'execution_started', `Beginning ARAMIS execution for run ${runId}`);

    // Fetch run configuration
    console.log(`Fetching run configuration for ${runId}...`);
    const runConfig = await fetchRunConfig(apiBaseUrl, runId);
    await logRunEvent(apiBaseUrl, runId, 'config_loaded', 'Run configuration loaded successfully');

    // Create work directory
    await mkdir(workDir, { recursive: true });
    console.log(`Created work directory: ${workDir}`);

    // Generate ARAMIS config
    const outputDir = join(workDir, 'output');
    await mkdir(outputDir, { recursive: true });

    // For now, assume datasets are locally available
    // In production, fetch from R2/S3
    const trainCsvPath = resolve(`/tmp/datasets/${runConfig.trainDatasetId}.csv`);
    const testCsvPath = runConfig.testDatasetId ? resolve(`/tmp/datasets/${runConfig.testDatasetId}.csv`) : null;

    const tomlConfig = generateConfig(runConfig, trainCsvPath, testCsvPath, outputDir);
    const configPath = join(workDir, 'config.toml');

    await writeFile(configPath, tomlConfig, 'utf-8');
    console.log(`Generated ARAMIS config at: ${configPath}`);
    await logRunEvent(apiBaseUrl, runId, 'config_generated', 'ARAMIS configuration generated');

    // Validate config
    console.log('Validating ARAMIS configuration...');
    await executeAramis(env.ARAMIS_BINARY_PATH, configPath);

    // Execute ARAMIS
    console.log('Starting ARAMIS execution...');
    await logRunEvent(apiBaseUrl, runId, 'execution_running', 'ARAMIS pipeline execution in progress');

    const output = await executeAramis(env.ARAMIS_BINARY_PATH, configPath);

    // Parse output and extract metrics
    const parsedOutput = parseAramixOutput(output);
    console.log(`Parsed ARAMIS output: best_score=${parsedOutput.best_score}, duration=${parsedOutput.total_duration_ms}ms`);

    // Parse and log output
    if (output) {
      const lines = output.split('\n');
      for (const line of lines) {
        if (line.trim()) {
          console.log(`ARAMIS: ${line}`);
        }
      }
    }

    const duration = Date.now() - startTime;
    await logRunEvent(apiBaseUrl, runId, 'execution_completed', `ARAMIS execution completed in ${duration}ms`);

    // Upload artifacts
    console.log(`Registering ${parsedOutput.artifacts.length} artifacts...`);
    for (const artifact of parsedOutput.artifacts) {
      const artifactPath = join(outputDir, artifact.path);
      try {
        const stats = await stat(artifactPath);
        await registerArtifact(
          apiBaseUrl,
          runId,
          artifact.type,
          artifactPath,
          artifact.contentType,
          stats.size
        );
        console.log(`Registered artifact: ${artifact.type} (${stats.size} bytes)`);
      } catch (err) {
        console.warn(`Failed to register artifact ${artifact.type}:`, err);
        // Continue with other artifacts
      }
    }

    // Cleanup
    await rm(workDir, { recursive: true, force: true });

    return {
      success: true,
      message: 'ARAMIS execution completed successfully',
      duration_ms: duration,
    };
  } catch (error) {
    const duration = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';

    try {
      await logRunEvent(apiBaseUrl, runId, 'execution_failed', `Execution failed: ${errorMessage}`);
    } catch (logError) {
      console.error('Failed to log error event:', logError);
    }

    // Cleanup on error
    try {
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
