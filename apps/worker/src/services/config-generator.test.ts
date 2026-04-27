import { describe, expect, it } from 'vitest';
import { generateConfig, type Run } from './config-generator';

const baseRun: Run = {
  id: 'run-1',
  projectId: 'project-1',
  trainDatasetId: '550e8400-e29b-41d4-a716-446655440000',
  testDatasetId: null,
  targetColumn: 'target',
  taskType: 'classification',
  metric: 'roc_auc',
  cvStrategy: 'automatic',
  modelFamilies: ['aramis_standard'],
  configSnapshot: null,
};

describe('config-generator UI/backend/ARAMIS contract', () => {
  it('maps ARAMIS profile selections to search_level without external model flags', () => {
    const toml = generateConfig(
      { ...baseRun, modelFamilies: ['aramis_advanced'] },
      'C:/tmp/train.csv',
      null,
      'C:/tmp/out'
    );

    expect(toml).toContain('search_level = "advanced"');
    expect(toml).toContain('enable_xgboost = false');
    expect(toml).toContain('enable_lightgbm = false');
    expect(toml).toContain('enable_catboost = false');
  });

  it('keeps legacy unsupported family names from enabling rejected ARAMIS flags', () => {
    const toml = generateConfig(
      { ...baseRun, modelFamilies: ['xgboost', 'lightgbm'] },
      'C:/tmp/train.csv',
      null,
      'C:/tmp/out'
    );

    expect(toml).toContain('enable_xgboost = false');
    expect(toml).toContain('enable_lightgbm = false');
  });

  it('does not serialize cvStrategy because the ARAMIS TOML has no supported UI mapping yet', () => {
    const toml = generateConfig(
      { ...baseRun, cvStrategy: 'time_series_split' },
      'C:/tmp/train.csv',
      null,
      'C:/tmp/out'
    );

    expect(toml).not.toContain('time_series_split');
    expect(toml).not.toContain('cv_strategy');
  });
});

describe('config-generator · TOML injection protection', () => {
  it('rejects a targetColumn that breaks out of the TOML string', () => {
    expect(() =>
      generateConfig(
        { ...baseRun, targetColumn: 'col"\nmalicious = true\nx' },
        '/tmp/train.csv',
        null,
        '/tmp/out'
      )
    ).toThrow();
  });

  it('rejects a metric containing a control character', () => {
    expect(() =>
      generateConfig(
        { ...baseRun, metric: 'roc_auc\x01bad' },
        '/tmp/train.csv',
        null,
        '/tmp/out'
      )
    ).toThrow();
  });

  it('rejects a targetColumn that is too long or contains invalid characters', () => {
    expect(() =>
      generateConfig(
        { ...baseRun, targetColumn: 'a'.repeat(200) },
        '/tmp/train.csv',
        null,
        '/tmp/out'
      )
    ).toThrow();
  });

  it('accepts a normal targetColumn', () => {
    expect(() =>
      generateConfig(
        { ...baseRun, targetColumn: 'my_target_column' },
        '/tmp/train.csv',
        null,
        '/tmp/out'
      )
    ).not.toThrow();
  });

  it('rejects an unknown metric not in the allowlist', () => {
    expect(() =>
      generateConfig(
        { ...baseRun, metric: 'not_a_valid_metric' },
        '/tmp/train.csv',
        null,
        '/tmp/out'
      )
    ).toThrow();
  });

  it('accepts all supported metrics', () => {
    const validMetrics = ['roc_auc', 'accuracy', 'f1', 'rmse', 'mae', 'smape', 'rmsle', 'r2'];
    for (const metric of validMetrics) {
      expect(() =>
        generateConfig({ ...baseRun, metric }, '/tmp/train.csv', null, '/tmp/out')
      ).not.toThrow();
    }
  });

  it('escapes backslashes in paths written to TOML', () => {
    const toml = generateConfig(baseRun, 'C:\\tmp\\train.csv', null, 'C:\\tmp\\out');
    // No raw backslash sequences that TOML would misinterpret as escape codes
    const dataSection = toml.split('[io]')[0];
    expect(dataSection).not.toMatch(/\\[^/]/); // no backslash followed by non-slash
  });
});
