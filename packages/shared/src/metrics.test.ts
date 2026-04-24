import { describe, expect, it } from 'vitest';
import { compareMetricScores, isLowerBetterMetric } from './metrics';

describe('metric direction helpers', () => {
  it('classifies minimization metrics', () => {
    expect(isLowerBetterMetric('rmse')).toBe(true);
    expect(isLowerBetterMetric('RMSLE')).toBe(true);
    expect(isLowerBetterMetric('roc_auc')).toBe(false);
  });

  it('sorts scores according to metric direction', () => {
    expect([0.45, 0.12, 0.30].sort((a, b) => compareMetricScores('rmse', a, b))).toEqual([
      0.12,
      0.30,
      0.45,
    ]);
    expect([0.87, 0.91, 0.82].sort((a, b) => compareMetricScores('roc_auc', a, b))).toEqual([
      0.91,
      0.87,
      0.82,
    ]);
  });
});
