// Shared champion-derivation helper.
// Extracted from the legacy ResultsHero component so it can be reused
// by ResultsDashboard without pulling in dead UI code.

import type { Results } from './api/client';
import { extractModelName, normaliseModelKey, LOWER_IS_BETTER } from './modelName';

/**
 * Determine the winning model and its score from a Results payload.
 * Preference order:
 *   1. Model artifact produced by PHASE3_FINAL / PHASE4_SUBMISSION
 *   2. Top entry in `model_scores` (sort direction depends on metric)
 *   3. Generic "Champion Model" placeholder with `best_score`
 */
export function getChampionFromResults(
  results: Results,
  metric = ''
): { name: string; score: number } | null {
  const lowerIsBetter = LOWER_IS_BETTER.includes(metric.toLowerCase());
  const modelArtifacts = results.artifacts.filter(
    (a) => a.type === 'model' || a.type === 'model_file' || a.type === 'MODEL'
  );

  if (modelArtifacts.length === 0) {
    if (results.model_scores && Object.keys(results.model_scores).length > 0) {
      const [topKey, topScore] = Object.entries(results.model_scores)
        .sort(([, a], [, b]) => (lowerIsBetter ? a - b : b - a))[0];
      return { name: normaliseModelKey(topKey), score: topScore };
    }
    if (results.best_score !== null && results.best_score !== undefined) {
      return { name: 'Champion Model', score: results.best_score };
    }
    return null;
  }

  const champion =
    modelArtifacts.find(
      (a) => a.source_phase === 'PHASE3_FINAL' || a.source_phase === 'PHASE4_SUBMISSION'
    ) ?? modelArtifacts[0];

  const score = results.best_score;
  if (score === null || score === undefined) return null;

  return {
    name: extractModelName(champion.storage_key, champion.source_phase),
    score,
  };
}
