import { describe, expect, it } from 'vitest';
import { metricScoreBarPercent } from './scoreDisplay';

describe('metricScoreBarPercent', () => {
  it('makes the lowest regression error the strongest bar', () => {
    const scores = [0.12, 0.45, 0.30];

    expect(metricScoreBarPercent('rmse', 0.12, scores)).toBe(100);
    expect(metricScoreBarPercent('rmse', 0.45, scores)).toBe(0);
    expect(metricScoreBarPercent('rmse', 0.12, scores)).toBeGreaterThan(
      metricScoreBarPercent('rmse', 0.30, scores)
    );
  });

  it('makes the highest classification score the strongest bar', () => {
    const scores = [0.91, 0.87, 0.82];

    expect(metricScoreBarPercent('roc_auc', 0.91, scores)).toBe(100);
    expect(metricScoreBarPercent('roc_auc', 0.82, scores)).toBe(0);
  });
});
