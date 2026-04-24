import { describe, expect, it } from 'vitest';
import { AramisRunProfileSchema, RunFormDataSchema } from '@aramis/shared/schemas';
import {
  READ_ONLY_CV_STRATEGY,
  RUN_PROFILE_OPTIONS,
  RUN_PROFILE_PRESETS,
} from './run-form-contract';

describe('wizard shared contract', () => {
  it('exposes only ARAMIS-supported profiles in presets and custom options', () => {
    const optionValues = RUN_PROFILE_OPTIONS.map((option) => option.value);
    const presetValues = Object.values(RUN_PROFILE_PRESETS).map((preset) => preset.profile);

    expect(new Set(optionValues)).toEqual(new Set([
      'aramis_light',
      'aramis_standard',
      'aramis_advanced',
    ]));

    for (const value of [...optionValues, ...presetValues]) {
      expect(() => AramisRunProfileSchema.parse(value)).not.toThrow();
    }
  });

  it('pins the wizard cvStrategy to the shared read-only automatic contract', () => {
    expect(READ_ONLY_CV_STRATEGY).toBe('automatic');

    expect(() =>
      RunFormDataSchema.parse({
        projectId: 'default',
        trainDatasetId: '550e8400-e29b-41d4-a716-446655440000',
        testDatasetId: '',
        targetColumn: 'target',
        taskType: 'classification',
        metric: 'roc_auc',
        cvStrategy: READ_ONLY_CV_STRATEGY,
        modelFamilies: ['aramis_standard'],
      })
    ).not.toThrow();
  });
});
