/**
 * ARAMIS Output Parser
 * Extracts metrics and artifacts from ARAMIS execution output
 */

import { readdir, readFile, stat } from 'fs/promises';
import { join, relative, extname } from 'path';

export interface ScannedArtifact {
  type: string;
  path: string;       // absolute path on disk
  relPath: string;    // path relative to outputDir
  contentType: string;
  size: number;
}

export interface TopFeature {
  rank: number;
  name: string;
  scenario: string;
  delta_cv: number;
  model: string;
}

export interface RunDiagnostics {
  excluded_count: number;
  failures_by_reason: Record<string, number>;
  exclusions_by_reason: Record<string, number>;
}

export interface ScannedOutput {
  best_score: number | null;
  baseline_score: number | null;
  model_scores: Record<string, number> | null;
  model_stds: Record<string, number> | null;
  n_train: number | null;
  n_test: number | null;
  repro_seed: number | null;
  top_features: TopFeature[] | null;
  holdout_score: number | null;
  phase2_confirmed_count: number | null;
  phase2_rejected_count: number | null;
  failed_candidates_count: number | null;
  diagnostics: RunDiagnostics | null;
  total_duration_ms: number;
  phase_durations: Record<string, number>;
  artifacts: ScannedArtifact[];
}

export interface ParsedOutput {
  best_score: number | null;
  baseline_score: number | null;
  model_scores: Record<string, number> | null;
  total_duration_ms: number;
  phase_durations: Record<string, number>;
  artifacts: Array<{
    type: string;
    path: string;
    contentType: string;
  }>;
  logs: string;
}

/**
 * Parse ARAMIS stdout output to extract metrics
 */
export function parseAramixOutput(stdout: string, stderrOutput?: string): ParsedOutput {
  const logs = stdout + (stderrOutput ? '\n' + stderrOutput : '');

  // Extract best score from ARAMIS output
  // ARAMIS typically outputs "Best score: X.XXXXX"
  const scoreMatch = stdout.match(/Best score[:\s]+(\d+\.?\d*)/i);
  const bestScore = scoreMatch ? parseFloat(scoreMatch[1]) : null;

  // Extract phase durations if available
  const phaseDurations: Record<string, number> = {};
  const phaseMatches = stdout.matchAll(/Phase\s+(\w+)[:\s]+(\d+)ms/gi);
  for (const match of phaseMatches) {
    phaseDurations[match[1].toLowerCase()] = parseInt(match[2], 10);
  }

  // Calculate total duration from phase durations or from summary
  let totalDuration = 0;
  if (Object.keys(phaseDurations).length > 0) {
    totalDuration = Object.values(phaseDurations).reduce((a, b) => a + b, 0);
  } else {
    // Look for total execution time
    const timeMatch = stdout.match(/Total[^:]*?:\s*(\d+)(?:ms|s)/i);
    if (timeMatch) {
      const unit = stdout.match(/Total[^:]*?:\s*\d+(ms|s)/i)?.[1];
      totalDuration = parseInt(timeMatch[1], 10) * (unit === 's' ? 1000 : 1);
    }
  }

  // Extract artifact references
  // ARAMIS outputs files to output_path specified in config
  const artifacts = [];
  const artifactPatterns = [
    { type: 'report', pattern: /final_report\.html?/i },
    { type: 'export_csv', pattern: /results\.csv/i },
    { type: 'log', pattern: /aramis_summary\.txt/i },
    { type: 'diagnostic', pattern: /diagnostic\.json/i },
  ];

  for (const { type, pattern } of artifactPatterns) {
    if (pattern.test(stdout)) {
      artifacts.push({
        type,
        path: stdout.match(pattern)?.[0] || '',
        contentType: type === 'export_csv' ? 'text/csv' : 'text/plain',
      });
    }
  }

  return {
    best_score: bestScore,
    baseline_score: null,
    model_scores: null,
    total_duration_ms: totalDuration,
    phase_durations: phaseDurations,
    artifacts,
    logs,
  };
}

/**
 * Classify a file by name/extension into an artifact type + content type.
 */
function classifyFile(name: string): { type: string; contentType: string } {
  const lower = name.toLowerCase();
  const ext = extname(lower);

  if (lower.endsWith('.html') || lower.endsWith('.htm')) {
    if (lower.includes('report')) return { type: 'report', contentType: 'text/html' };
    return { type: 'report', contentType: 'text/html' };
  }
  if (ext === '.csv') {
    if (lower.includes('submission') || lower.includes('predictions') || lower.includes('results')) {
      return { type: 'export_csv', contentType: 'text/csv' };
    }
    return { type: 'export_csv', contentType: 'text/csv' };
  }
  if (ext === '.json') {
    if (lower.includes('metric') || lower.includes('summary') || lower.includes('diagnostic') || lower.includes('audit')) {
      return { type: 'diagnostic', contentType: 'application/json' };
    }
    return { type: 'diagnostic', contentType: 'application/json' };
  }
  if (ext === '.txt' || ext === '.log') {
    return { type: 'log', contentType: 'text/plain' };
  }
  if (ext === '.parquet') return { type: 'export_csv', contentType: 'application/octet-stream' };
  if (ext === '.joblib' || ext === '.pkl' || ext === '.pickle' || ext === '.bin') {
    return { type: 'model', contentType: 'application/octet-stream' };
  }
  return { type: 'other', contentType: 'application/octet-stream' };
}

/**
 * Walk a directory recursively, returning absolute file paths (skips dot-dirs).
 */
async function walkDir(dir: string, depth = 0, maxDepth = 6): Promise<string[]> {
  if (depth > maxDepth) return [];
  const out: string[] = [];
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const p = join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...(await walkDir(p, depth + 1, maxDepth)));
    } else if (entry.isFile()) {
      out.push(p);
    }
  }
  return out;
}

/**
 * Try to extract best_score and baseline_score from JSON files in the output dir.
 * Searches common key names; baseline_score is populated when ARAMIS outputs it.
 */
async function findScoresInFiles(files: string[]): Promise<{
  best_score: number | null;
  baseline_score: number | null;
  model_scores: Record<string, number> | null;
}> {
  const bestKeys = ['best_score', 'bestScore', 'score', 'best_metric', 'bestMetric', 'leaderboard_score', 'metric_value', 'final_score'];
  const baselineKeys = ['baseline_score', 'baselineScore', 'baseline_metric', 'naive_score', 'dummy_score', 'baseline'];
  const modelScoresKeys = ['model_scores', 'modelScores', 'model_results', 'leaderboard'];

  const candidates = files.filter((f) => {
    const lower = f.toLowerCase();
    return lower.endsWith('.json') && (lower.includes('metric') || lower.includes('summary') || lower.includes('result') || lower.includes('score') || lower.includes('final') || lower.includes('diagnostic'));
  });
  const toScan = candidates.length > 0 ? candidates : files.filter((f) => f.toLowerCase().endsWith('.json'));

  let best_score: number | null = null;
  let baseline_score: number | null = null;
  let model_scores: Record<string, number> | null = null;

  for (const f of toScan) {
    try {
      const raw = await readFile(f, 'utf-8');
      const data = JSON.parse(raw);
      if (best_score === null) {
        const found = searchForKey(data, bestKeys);
        if (found !== null && Number.isFinite(found)) best_score = found;
      }
      if (baseline_score === null) {
        const found = searchForKey(data, baselineKeys);
        if (found !== null && Number.isFinite(found)) baseline_score = found;
      }
      if (model_scores === null) {
        const found = extractModelScores(data, modelScoresKeys);
        if (found !== null) model_scores = found;
      }
    } catch {
      // skip non-JSON or unparseable
    }
    if (best_score !== null && baseline_score !== null && model_scores !== null) break;
  }

  return { best_score, baseline_score, model_scores };
}

/**
 * Extract a dict of model_name → score from a parsed JSON object.
 * Accepts: { "model_scores": { "lightgbm": 0.876, ... } }
 * Also accepts a top-level dict where all values are finite numbers (leaderboard format).
 */
function extractModelScores(
  obj: unknown,
  keys: string[]
): Record<string, number> | null {
  if (obj === null || typeof obj !== 'object') return null;
  const o = obj as Record<string, unknown>;

  for (const k of keys) {
    if (k in o && o[k] !== null && typeof o[k] === 'object') {
      const candidate = o[k] as Record<string, unknown>;
      const result: Record<string, number> = {};
      for (const [name, val] of Object.entries(candidate)) {
        if (typeof val === 'number' && Number.isFinite(val)) {
          result[name] = val;
        }
      }
      if (Object.keys(result).length > 0) return result;
    }
  }

  // Recurse one level
  for (const v of Object.values(o)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      const nested = extractModelScores(v, keys);
      if (nested !== null) return nested;
    }
  }

  return null;
}

function searchForKey(obj: unknown, keys: string[]): number | null {
  if (obj === null || obj === undefined) return null;
  if (typeof obj !== 'object') return null;
  const o = obj as Record<string, unknown>;
  for (const k of keys) {
    if (k in o && typeof o[k] === 'number') return o[k] as number;
  }
  for (const v of Object.values(o)) {
    if (v && typeof v === 'object') {
      const nested = searchForKey(v, keys);
      if (nested !== null) return nested;
    }
  }
  return null;
}

/**
 * Parse ARAMIS audit log to compute per-phase durations from ISO8601 timestamps.
 * Audit format: ISO8601|run_id|STEP_NAME|STATUS|detail
 * Handles the common case where ARAMIS emits only COMPLETE events by deriving
 * a phase's start time from the previous event's timestamp.
 */
async function parseAuditLog(auditPath: string): Promise<{
  phaseDurations: Record<string, number>;
  phaseOrder: string[];
  totalMs: number;
}> {
  const ARAMIS_PHASES = [
    'CSV_PARSE', 'DEDUP', 'SPLIT', 'PREFILTER_PHASE', 'CANDIDATE_GEN',
    'PHASE1_SCREENING', 'PHASE2_CONFIRMATION', 'PHASE3_FINAL', 'PHASE4_SUBMISSION',
  ];
  const phaseDurations: Record<string, number> = {};
  const phaseOrder: string[] = [];

  let content: string;
  try {
    content = await readFile(auditPath, 'utf-8');
  } catch {
    return { phaseDurations, phaseOrder, totalMs: 0 };
  }

  const lines = content.split('\n').filter((l) => l.trim());
  if (lines.length === 0) return { phaseDurations, phaseOrder, totalMs: 0 };

  const starts: Record<string, number> = {};
  const ends: Record<string, number> = {};
  let prevTs: number | null = null;
  let firstTs: number | null = null;
  let lastTs: number | null = null;

  for (const line of lines) {
    const parts = line.split('|');
    if (parts.length < 4) continue;
    const ts = Date.parse(parts[0]);
    if (!Number.isFinite(ts)) continue;
    const step = parts[2];
    const status = parts[3];

    if (firstTs === null) firstTs = ts;
    lastTs = ts;

    if (!ARAMIS_PHASES.includes(step)) {
      prevTs = ts;
      continue;
    }

    if (status === 'STARTED' || status === 'RUNNING') {
      if (!(step in starts)) {
        starts[step] = ts;
        if (!phaseOrder.includes(step)) phaseOrder.push(step);
      }
    } else if (status === 'COMPLETE' || status === 'OK' || status === 'SUCCESS' || status === 'COMPLETED') {
      // First COMPLETE for this phase wins — derive start from prior event if no STARTED seen.
      if (!(step in ends)) {
        if (!(step in starts)) {
          // Synthesize start: use prev phase's end (or prevTs, or firstTs)
          starts[step] = prevTs ?? firstTs ?? ts;
          if (!phaseOrder.includes(step)) phaseOrder.push(step);
        }
        ends[step] = ts;
      }
    }
    prevTs = ts;
  }

  for (const phase of phaseOrder) {
    const s = starts[phase];
    const e = ends[phase];
    if (s !== undefined && e !== undefined && e >= s) {
      phaseDurations[phase] = e - s;
    }
  }

  const totalMs = firstTs !== null && lastTs !== null ? lastTs - firstTs : 0;
  return { phaseDurations, phaseOrder, totalMs };
}

/**
 * Parse ARAMIS final_metrics.txt (pipe-delimited) to extract per-model scores
 * and baseline scores. Format per line:
 *   candidate_id|scenario|metric_name|score_cv|score_baseline_cv|delta_cv
 */
export async function parseFinalMetrics(outputDir: string): Promise<{
  model_scores: Record<string, number>;
  baseline_scores: Record<string, number>;
}> {
  const model_scores: Record<string, number> = {};
  const baseline_scores: Record<string, number> = {};
  try {
    const content = await readFile(join(outputDir, 'final_metrics.txt'), 'utf-8');
    for (const line of content.split('\n')) {
      const parts = line.trim().split('|');
      if (parts.length < 6) continue;
      const [candidateId, , , scoreCvStr, scoreBaselineCvStr] = parts;
      const scoreCv = parseFloat(scoreCvStr);
      const scoreBaselineCv = parseFloat(scoreBaselineCvStr);
      if (Number.isFinite(scoreCv)) model_scores[candidateId] = scoreCv;
      if (Number.isFinite(scoreBaselineCv)) baseline_scores[candidateId] = scoreBaselineCv;
    }
  } catch {
    // file not present — normal for older runs
  }
  return { model_scores, baseline_scores };
}

/**
 * Parse ARAMIS final_report.txt to extract evaluation context:
 * n_train, n_test, repro_seed, metric.
 */
export async function parseFinalReport(outputDir: string): Promise<{
  n_train: number | null;
  n_test: number | null;
  repro_seed: number | null;
}> {
  let n_train: number | null = null;
  let n_test: number | null = null;
  let repro_seed: number | null = null;
  try {
    const content = await readFile(join(outputDir, 'final_report.txt'), 'utf-8');
    for (const line of content.split('\n')) {
      const m_train = line.match(/^n_train:\s*(\d+)/);
      if (m_train) n_train = parseInt(m_train[1], 10);
      const m_test = line.match(/^n_test:\s*(\d+)/);
      if (m_test) n_test = parseInt(m_test[1], 10);
      const m_seed = line.match(/^repro_seed:\s*(\d+)/);
      if (m_seed) repro_seed = parseInt(m_seed[1], 10);
    }
  } catch {
    // file not present — normal for older runs
  }
  return { n_train, n_test, repro_seed };
}

/**
 * Parse ARAMIS audit log for NESTED_CV_ESTIMATE lines to extract per-model std.
 * Format: ISO8601|run_id|Phase4Submission|OK|NESTED_CV_ESTIMATE|model=X|mean=Y|std=Z
 */
export async function parseNestedCvStds(auditPath: string): Promise<Record<string, number>> {
  const stds: Record<string, number> = {};
  try {
    const content = await readFile(auditPath, 'utf-8');
    for (const line of content.split('\n')) {
      if (!line.includes('NESTED_CV_ESTIMATE')) continue;
      const modelMatch = line.match(/model=([^|]+)/);
      const stdMatch = line.match(/std=([0-9.eE+-]+)/);
      if (modelMatch && stdMatch) {
        const std = parseFloat(stdMatch[1]);
        if (Number.isFinite(std)) stds[modelMatch[1]] = std;
      }
    }
  } catch {
    // no audit log
  }
  return stds;
}

/**
 * Parse ARAMIS phase1_top20.txt to extract ranked feature importance.
 * Format per line:
 *   rank=N|candidate_id=X|scenario=Y|delta_cv=Z|model_name=W
 * Returns features sorted by rank ascending (most important first).
 */
export async function parsePhase1Top20(outputDir: string): Promise<TopFeature[]> {
  const features: TopFeature[] = [];
  let content: string;
  try {
    content = await readFile(join(outputDir, 'log', 'phase1_top20.txt'), 'utf-8');
  } catch {
    return features;
  }

  for (const line of content.split('\n')) {
    if (!line.trim()) continue;
    const rankMatch = line.match(/rank=(\d+)/);
    const idMatch = line.match(/candidate_id=([^|]+)/);
    const scenarioMatch = line.match(/scenario=([^|]+)/);
    const deltaMatch = line.match(/delta_cv=([0-9eE.+-]+)/);
    const modelMatch = line.match(/model_name=([^|]+)/);

    if (!rankMatch || !idMatch || !deltaMatch) continue;
    const delta = parseFloat(deltaMatch[1]);
    if (!Number.isFinite(delta)) continue;

    features.push({
      rank: parseInt(rankMatch[1], 10),
      name: idMatch[1].trim(),
      scenario: scenarioMatch?.[1].trim() ?? '',
      delta_cv: delta,
      model: modelMatch?.[1].trim() ?? '',
    });
  }

  features.sort((a, b) => a.rank - b.rank);
  return features;
}

/**
 * Parse ARAMIS kaggle_score.txt for the external public leaderboard score.
 * Format: key = value, one per line. We care about `public_score`.
 * Returns null if the file is absent or the score is not parseable.
 */
export async function parseKaggleScore(outputDir: string): Promise<number | null> {
  try {
    const content = await readFile(join(outputDir, 'kaggle_score.txt'), 'utf-8');
    const m = content.match(/^public_score\s*=\s*([0-9eE.+-]+)/m);
    if (!m) return null;
    const v = parseFloat(m[1]);
    return Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}

/**
 * Parse ARAMIS phase2_results.csv to count candidates that passed Phase 2 vs rejected.
 * The full CSV remains available as an artifact for drill-down; here we
 * extract the high-level summary that drives the dashboard badge.
 */
export async function parsePhase2Results(outputDir: string): Promise<{
  confirmed: number;
  rejected: number;
} | null> {
  let content: string;
  try {
    content = await readFile(join(outputDir, 'phase2_results.csv'), 'utf-8');
  } catch {
    return null;
  }

  const lines = content.split('\n').filter((l) => l.trim());
  if (lines.length < 2) return null;

  const header = lines[0].split(',').map((c) => c.trim().toLowerCase());
  const decisionCol = header.indexOf('decision');
  if (decisionCol < 0) return null;

  let confirmed = 0;
  let rejected = 0;
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',');
    const decision = (cols[decisionCol] ?? '').trim().toUpperCase();
    if (decision === 'PASSED_P2' || decision === 'CONFIRMED') confirmed++;
    else if (decision === 'REJECTED') rejected++;
  }

  return { confirmed, rejected };
}

/**
 * Parse ARAMIS log/failed_candidates.txt for failure counts grouped by reason.
 * Format per line:
 *   candidate_id=X|phase=Y|reason=Z|detail=...
 */
export async function parseFailedCandidates(outputDir: string): Promise<{
  count: number;
  byReason: Record<string, number>;
}> {
  const byReason: Record<string, number> = {};
  let count = 0;
  try {
    const content = await readFile(join(outputDir, 'log', 'failed_candidates.txt'), 'utf-8');
    for (const line of content.split('\n')) {
      if (!line.trim()) continue;
      const m = line.match(/reason=([^|]+)/);
      const reason = m ? m[1].trim() : 'UNKNOWN';
      byReason[reason] = (byReason[reason] ?? 0) + 1;
      count++;
    }
  } catch {
    // file absent — leave count at 0
  }
  return { count, byReason };
}

/**
 * Parse ARAMIS log/aramis_exclusions.txt for exclusion counts by criteria.
 * CSV with header — we only need the `criteria` column.
 */
export async function parseExclusions(outputDir: string): Promise<{
  count: number;
  byReason: Record<string, number>;
}> {
  const byReason: Record<string, number> = {};
  let count = 0;
  try {
    const content = await readFile(join(outputDir, 'log', 'aramis_exclusions.txt'), 'utf-8');
    const lines = content.split('\n').filter((l) => l.trim());
    if (lines.length < 2) return { count, byReason };
    const header = lines[0].split(',').map((c) => c.trim().toLowerCase());
    const criteriaCol = header.indexOf('criteria');
    if (criteriaCol < 0) return { count, byReason };
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',');
      const reason = (cols[criteriaCol] ?? 'UNKNOWN').trim() || 'UNKNOWN';
      byReason[reason] = (byReason[reason] ?? 0) + 1;
      count++;
    }
  } catch {
    // file absent
  }
  return { count, byReason };
}

/**
 * Scan the ARAMIS output directory to extract artifacts and metrics without
 * relying on stdout. This is the preferred path — `parseAramixOutput` remains
 * for mock/test compatibility only.
 */
export async function scanOutputDir(outputDir: string): Promise<ScannedOutput> {
  const files = await walkDir(outputDir);

  const artifacts: ScannedArtifact[] = [];
  for (const f of files) {
    const rel = relative(outputDir, f).split('\\').join('/');
    // Skip the run's own config copy and internal audit plumbing.
    if (rel === 'config.toml') continue;
    let size = 0;
    try {
      size = (await stat(f)).size;
    } catch {
      continue;
    }
    const { type, contentType } = classifyFile(f);
    artifacts.push({ type, path: f, relPath: rel, contentType, size });
  }

  const { best_score, baseline_score, model_scores } = await findScoresInFiles(files);

  // Use the audit log as the authoritative source for phase durations.
  const auditPath = join(outputDir, 'log', 'aramis_audit.txt');
  const { phaseDurations, totalMs } = await parseAuditLog(auditPath);

  // Correction 1: extract per-model std from nested CV audit log
  const model_stds_raw = await parseNestedCvStds(auditPath);
  const model_stds = Object.keys(model_stds_raw).length > 0 ? model_stds_raw : null;

  // Correction 1+2: parse final_metrics.txt for detailed per-model scores/baselines
  const metricsData = await parseFinalMetrics(outputDir);
  // If findScoresInFiles didn't find model_scores, use final_metrics.txt data
  const finalModelScores = model_scores ?? (Object.keys(metricsData.model_scores).length > 0 ? metricsData.model_scores : null);
  // Use first baseline from final_metrics if not found in JSON
  const finalBaseline = baseline_score ?? (() => {
    const vals = Object.values(metricsData.baseline_scores);
    return vals.length > 0 ? vals[0] : null;
  })();

  // Correction 2: parse final_report.txt for evaluation context
  const reportData = await parseFinalReport(outputDir);

  // Lot Feature Importance: parse phase1_top20.txt for ranked feature importance
  const topFeaturesRaw = await parsePhase1Top20(outputDir);
  const top_features = topFeaturesRaw.length > 0 ? topFeaturesRaw : null;

  // Lot Donnees ARAMIS completes: public score, Phase 2 pass count, diagnostics
  const holdout_score = await parseKaggleScore(outputDir);
  const phase2 = await parsePhase2Results(outputDir);
  const failed = await parseFailedCandidates(outputDir);
  const exclusions = await parseExclusions(outputDir);

  const diagnosticsHasContent =
    failed.count > 0 ||
    exclusions.count > 0 ||
    Object.keys(failed.byReason).length > 0 ||
    Object.keys(exclusions.byReason).length > 0;

  const diagnostics: RunDiagnostics | null = diagnosticsHasContent
    ? {
        excluded_count: exclusions.count,
        failures_by_reason: failed.byReason,
        exclusions_by_reason: exclusions.byReason,
      }
    : null;

  return {
    best_score,
    baseline_score: finalBaseline,
    model_scores: finalModelScores,
    model_stds,
    n_train: reportData.n_train,
    n_test: reportData.n_test,
    repro_seed: reportData.repro_seed,
    top_features,
    holdout_score,
    phase2_confirmed_count: phase2?.confirmed ?? null,
    phase2_rejected_count: phase2?.rejected ?? null,
    failed_candidates_count: failed.count > 0 ? failed.count : null,
    diagnostics,
    total_duration_ms: totalMs,
    phase_durations: phaseDurations,
    artifacts,
  };
}

/**
 * Determine artifact types to upload based on ARAMIS config
 */
export function getArtifactTypesToUpload(config: Record<string, any>): string[] {
  const types: string[] = [];

  if (config.output?.final_report) {
    types.push('report');
  }

  if (config.output?.feature_audit) {
    types.push('diagnostic');
  }

  if (config.submission?.enabled) {
    types.push('export_csv');
  }

  // Always upload logs
  types.push('log');

  return types;
}
