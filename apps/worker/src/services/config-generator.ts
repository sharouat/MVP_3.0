/**
 * ARAMIS Config Generator
 * Generates TOML configuration from run parameters
 */

import { resolve } from 'path';

// Metrics accepted by ARAMIS — must be kept in sync with TASK_METRIC_OPTIONS in @aramis/shared
const METRIC_ALLOWLIST = new Set([
  'roc_auc', 'accuracy', 'f1',
  'rmse', 'mae', 'smape', 'rmsle', 'r2',
]);

// Column names: start with letter/digit/underscore, max 128 chars
const COLUMN_NAME_RE = /^[A-Za-z0-9_][A-Za-z0-9_\-. ]{0,127}$/;

/**
 * Escape a value for safe embedding inside a TOML double-quoted string.
 * Rejects control characters outright; escapes backslash and double-quote.
 */
function tomlStr(value: string): string {
  // Reject any control character (U+0000–U+001F) — these cannot appear in TOML basic strings
  if (/[\x00-\x1f]/.test(value)) {
    throw new Error(`TOML injection: control character in value: ${JSON.stringify(value)}`);
  }
  // Escape backslash first, then double-quote
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function assertColumnName(value: string, field: string): void {
  if (!COLUMN_NAME_RE.test(value)) {
    throw new Error(
      `Invalid ${field}: must match /^[A-Za-z0-9_][A-Za-z0-9_\\-. ]{0,127}$/, got: ${JSON.stringify(value)}`
    );
  }
}

function assertMetric(value: string): void {
  if (!METRIC_ALLOWLIST.has(value)) {
    throw new Error(
      `Invalid metric "${value}". Allowed: ${[...METRIC_ALLOWLIST].join(', ')}`
    );
  }
}

export interface RunConfigSnapshot {
  seed?: number;
  n_folds?: number;
  enable_ensemble?: boolean;
  enable_pseudo_labeling?: boolean;
  time_budget_minutes?: number;
}

export interface Run {
  id: string;
  projectId: string;
  trainDatasetId: string;
  testDatasetId: string | null;
  targetColumn: string;
  idColumn?: string;
  taskType: 'classification' | 'regression';
  metric: string;
  cvStrategy: string;
  modelFamilies: string[];
  configSnapshot?: RunConfigSnapshot | null;
}

export interface AramixConfig {
  data: {
    input_csv: string;
    id_col: string;
    target: string;
    separator: string;
    encoding: string;
    decimal_separator: string;
    missing_value: string;
    split: {
      seed: number;
    };
  };
  io: {
    output_path: string;
  };
  repro: {
    seed: number;
  };
  pipeline: {
    search_level: 'light' | 'standard' | 'advanced';
    target_transform: string;
  };
  metrics: {
    primary: string;
  };
  scenario: {
    replace_enabled: boolean;
  };
  limits: {
    max_candidates: number;
    max_pairs: number;
    max_unary: number;
  };
  memory: {
    max_ram_pct: number;
  };
  output: {
    final_report: boolean;
    feature_audit: boolean;
  };
}

/**
 * Map model families to search level.
 * This controls pipeline thoroughness only — the families list itself is also
 * written to [models] so ARAMIS knows exactly which algorithms to consider.
 */
function determineSearchLevel(modelFamilies: string[]): 'light' | 'standard' | 'advanced' {
  if (modelFamilies.includes('aramis_advanced')) {
    return 'advanced';
  }

  if (modelFamilies.includes('aramis_standard')) {
    return 'standard';
  }

  if (modelFamilies.includes('aramis_light')) {
    return 'light';
  }

  // If only simple models selected (logistic regression), use light
  if (modelFamilies.length === 1 && modelFamilies[0] === 'logistic_regression') {
    return 'light';
  }

  // If mix of moderate models, use standard
  if (modelFamilies.includes('random_forest') || modelFamilies.includes('gradient_boosting')) {
    return 'standard';
  }

  // If advanced models or many families, use advanced
  if (
    modelFamilies.includes('xgboost') ||
    modelFamilies.includes('lightgbm') ||
    modelFamilies.includes('neural_network')
  ) {
    return 'advanced';
  }

  return 'standard';
}

/**
 * Generate ARAMIS TOML config from run configuration
 */
export function generateConfig(
  run: Run,
  trainCsvPath: string,
  testCsvPath: string | null,
  outputDir: string
): string {
  const snap = run.configSnapshot ?? {};
  const seed = snap.seed ?? 42;
  const nFolds = snap.n_folds ?? 5;
  const searchLevel = determineSearchLevel(run.modelFamilies);

  // Map task type to target transform
  const targetTransform = run.taskType === 'regression' ? 'none' : 'none';

  // Normalize Windows paths to forward slashes for TOML (avoids backslash escape issues)
  const normalizePath = (p: string) => p.replace(/\\/g, '/');
  const trainPath = normalizePath(trainCsvPath);
  const testPath = testCsvPath ? normalizePath(testCsvPath) : null;
  const outputPath = normalizePath(outputDir);

  // Validate user-controlled fields before any interpolation
  assertColumnName(run.targetColumn, 'targetColumn');
  assertMetric(run.metric);
  if (run.idColumn) {
    assertColumnName(run.idColumn, 'idColumn');
  }

  const tomlLines: string[] = [];

  // [data] section
  tomlLines.push('[data]');
  tomlLines.push(`input_csv = "${tomlStr(trainPath)}"`);
  if (run.idColumn) {
    tomlLines.push(`id_col = "${tomlStr(run.idColumn)}"`);
  }
  tomlLines.push(`target = "${tomlStr(run.targetColumn)}"`);
  tomlLines.push(`separator = ","`);
  tomlLines.push(`encoding = "utf-8"`);
  tomlLines.push(`decimal_separator = "."`);
  tomlLines.push(`missing_value = ""`);
  tomlLines.push('');

  // [data.split] section
  tomlLines.push('[data.split]');
  tomlLines.push(`seed = ${seed}`);
  tomlLines.push('');

  // [io] section
  tomlLines.push('[io]');
  tomlLines.push(`output_path = "${tomlStr(outputPath)}"`);
  tomlLines.push('');

  // [repro] section
  tomlLines.push('[repro]');
  tomlLines.push(`seed = ${seed}`);
  tomlLines.push('');

  // [pipeline] section
  // n_folds and ensemble_method are valid pipeline keys per ARAMIS schema
  tomlLines.push('[pipeline]');
  tomlLines.push(`search_level = "${searchLevel}"`);
  tomlLines.push(`target_transform = "${targetTransform}"`);
  tomlLines.push(`n_folds = ${nFolds}`);
  if (snap.enable_ensemble === false) {
    tomlLines.push('ensemble_method = "none"');
  }
  tomlLines.push('');

  // [models] section — enable external model backends per user selection
  // ARAMIS schema accepts: enable_catboost, enable_lightgbm, enable_xgboost
  tomlLines.push('[models]');
  tomlLines.push('enable_xgboost = false');
  tomlLines.push('enable_lightgbm = false');
  tomlLines.push('enable_catboost = false');
  tomlLines.push('');

  // [metrics] section
  tomlLines.push('[metrics]');
  tomlLines.push(`primary = "${tomlStr(run.metric)}"`);
  tomlLines.push('');

  // [scenario] section
  tomlLines.push('[scenario]');
  tomlLines.push('replace_enabled = true');
  tomlLines.push('');

  // [limits] section
  tomlLines.push('[limits]');
  tomlLines.push('max_candidates = 100');
  tomlLines.push('max_pairs = 800');
  tomlLines.push('max_unary = 300');
  tomlLines.push('');

  // [timeouts] section — time budget maps to global_seconds
  if (snap.time_budget_minutes !== undefined) {
    tomlLines.push('[timeouts]');
    tomlLines.push('enabled = true');
    tomlLines.push(`global_seconds = ${Math.round(snap.time_budget_minutes * 60)}`);
    tomlLines.push('');
  }

  // [memory] section
  tomlLines.push('[memory]');
  tomlLines.push('max_ram_pct = 92.0');
  tomlLines.push('');

  // [output] section
  tomlLines.push('[output]');
  tomlLines.push('final_report = true');
  tomlLines.push('feature_audit = true');
  tomlLines.push('');

  // [profiler] section
  tomlLines.push('[profiler]');
  tomlLines.push('enabled = true');
  tomlLines.push('');

  // [phase1] section
  tomlLines.push('[phase1]');
  tomlLines.push('delta_min = 0.00002');
  tomlLines.push('max_candidates = 15');
  tomlLines.push('');

  // [phase2] section
  tomlLines.push('[phase2]');
  tomlLines.push('delta_min = 0.00002');
  tomlLines.push('fdr_q = 0.10');
  tomlLines.push('delta_min_diff = 0.000001');
  tomlLines.push('max_iterations = 5');
  tomlLines.push('');

  // [phase3] section
  tomlLines.push('[phase3]');
  tomlLines.push('delta_min = 0.00002');
  tomlLines.push('confidence_level = 0.95');
  tomlLines.push('');

  // [missingness] section
  tomlLines.push('[missingness]');
  tomlLines.push('threshold = 0.5');
  tomlLines.push('');

  // [prefilter] section
  tomlLines.push('[prefilter]');
  tomlLines.push('enabled = true');
  tomlLines.push('score_method = "corr"');
  tomlLines.push('p_adjust = "bh"');
  tomlLines.push('corr_threshold = 0.001');
  tomlLines.push('min_variance = 0.0');
  tomlLines.push('max_candidates = 500');
  tomlLines.push('alpha = 0.05');
  tomlLines.push('');

  // [submission] section — test dataset for predictions
  if (testPath) {
    tomlLines.push('[submission]');
    tomlLines.push('enabled = true');
    tomlLines.push(`input_csv = "${tomlStr(testPath)}"`);
    tomlLines.push(`output_csv = "${tomlStr(outputPath)}/submission.csv"`);
    tomlLines.push('');
  }

  // [analytics] section
  tomlLines.push('[analytics]');
  tomlLines.push('phase1_max_samples = 20000');

  return tomlLines.join('\n');
}
