export const LOWER_IS_BETTER_METRICS = ['rmse', 'mae', 'smape', 'rmsle'] as const;

export function isLowerBetterMetric(metric: string | null | undefined): boolean {
  if (!metric) return false;
  return LOWER_IS_BETTER_METRICS.includes(
    metric.toLowerCase() as (typeof LOWER_IS_BETTER_METRICS)[number]
  );
}

export function compareMetricScores(metric: string, a: number, b: number): number {
  return isLowerBetterMetric(metric) ? a - b : b - a;
}
