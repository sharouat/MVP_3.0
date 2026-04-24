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
