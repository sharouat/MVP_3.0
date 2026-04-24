import { isLowerBetterMetric } from '@aramis/shared';

export function metricScoreBarPercent(
  metric: string,
  score: number,
  scores: readonly number[]
): number {
  const finiteScores = scores.filter((value) => Number.isFinite(value));
  if (!Number.isFinite(score) || finiteScores.length === 0) return 0;

  const min = Math.min(...finiteScores);
  const max = Math.max(...finiteScores);
  if (min === max) return 100;

  const raw = isLowerBetterMetric(metric)
    ? (max - score) / (max - min)
    : (score - min) / (max - min);

  return Math.round(Math.max(0, Math.min(1, raw)) * 100);
}
