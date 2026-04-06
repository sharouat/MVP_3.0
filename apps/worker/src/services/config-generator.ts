/**
 * ARAMIS Config Generator
 * Generates TOML configuration from run parameters
 */

import { resolve } from 'path';

export interface Run {
  id: string;
  projectId: string;
  trainDatasetId: string;
  testDatasetId: string;
  targetColumn: string;
  idColumn?: string;
  taskType: 'classification' | 'regression';
  metric: string;
  cvStrategy: string;
  modelFamilies: string[];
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
 * Map model families to search level
 */
function determineSearchLevel(modelFamilies: string[]): 'light' | 'standard' | 'advanced' {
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
  outputDir: string,
  seed: number = 42
): string {
  const searchLevel = determineSearchLevel(run.modelFamilies);

  // Map task type to target transform
  const targetTransform = run.taskType === 'regression' ? 'none' : 'none';

  const tomlLines: string[] = [];

  // [data] section
  tomlLines.push('[data]');
  tomlLines.push(`input_csv = "${trainCsvPath}"`);
  tomlLines.push(`id_col = "${run.idColumn}"`);
  tomlLines.push(`target = "${run.targetColumn}"`);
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
  tomlLines.push(`output_path = "${outputDir}"`);
  tomlLines.push('');

  // [repro] section
  tomlLines.push('[repro]');
  tomlLines.push(`seed = ${seed}`);
  tomlLines.push('');

  // [pipeline] section
  tomlLines.push('[pipeline]');
  tomlLines.push(`search_level = "${searchLevel}"`);
  tomlLines.push(`target_transform = "${targetTransform}"`);
  tomlLines.push('');

  // [metrics] section
  tomlLines.push('[metrics]');
  tomlLines.push(`primary = "${run.metric}"`);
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

  // [analytics] section
  tomlLines.push('[analytics]');
  tomlLines.push('phase1_max_samples = 20000');

  return tomlLines.join('\n');
}
