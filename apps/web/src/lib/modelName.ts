import { LOWER_IS_BETTER_METRICS } from '@aramis/shared';

/**
 * Metrics where a lower value means a better model (minimization objectives).
 * Single source of truth — import this instead of repeating the array inline.
 */
export const LOWER_IS_BETTER: readonly string[] = LOWER_IS_BETTER_METRICS;

/**
 * Normalise a short model-score key (e.g. "xgboost", "lightgbm_v2") to a
 * human-readable display name.  Used when the API returns a model_scores dict
 * whose keys are short identifiers rather than storage paths.
 */
export function normaliseModelKey(key: string): string {
  const k = key.toLowerCase().replace(/[_\s-]/g, '');
  if (/lgbm|lightgbm/.test(k)) return 'LightGBM';
  if (/xgb|xgboost/.test(k)) return 'XGBoost';
  if (/rf|randomforest/.test(k)) return 'Random Forest';
  if (/logistic|logreg/.test(k)) return 'Logistic Regression';
  if (/lasso/.test(k)) return 'Lasso';
  if (/ridge/.test(k)) return 'Ridge';
  if (/elasticnet|elastic/.test(k)) return 'Elastic Net';
  if (/nn|neural|mlp/.test(k)) return 'Neural Network';
  if (/svm|svr/.test(k)) return 'SVM';
  if (/gbm|gradientboost/.test(k)) return 'Gradient Boosting';
  return key.replace(/[_-]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Infer a human-readable model name from an artifact storage key and optional source phase.
 * Shared by ResultsDashboard, champion.ts and exportPdf to avoid duplication.
 */
export function extractModelName(
  storageKey: string,
  sourcePhase?: string,
  {
    championLabel = 'Champion Model',
    unknownLabel = 'Model',
  }: { championLabel?: string; unknownLabel?: string } = {}
): string {
  const base = storageKey.split('/').pop()?.replace(/\.[^.]+$/, '').toLowerCase() ?? '';
  if (/lgbm|lightgbm/.test(base)) return 'LightGBM';
  if (/xgb|xgboost/.test(base)) return 'XGBoost';
  if (/rf|random.?forest/.test(base)) return 'Random Forest';
  if (/logistic|logreg|log.?reg/.test(base)) return 'Logistic Regression';
  if (/lasso/.test(base)) return 'Lasso';
  if (/ridge/.test(base)) return 'Ridge';
  if (/elasticnet|elastic/.test(base)) return 'Elastic Net';
  if (/nn|neural|mlp/.test(base)) return 'Neural Network';
  if (/svm|svr/.test(base)) return 'SVM';
  if (/gbm|gradient.?boost/.test(base)) return 'Gradient Boosting';
  if (sourcePhase === 'PHASE3_FINAL' || sourcePhase === 'PHASE4_SUBMISSION') return championLabel;
  return base.replace(/[_-]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) || unknownLabel;
}
