import type {
  AccuracyViewDto,
  ChampionViewDto,
  DeepDiveBlock,
  DeepDiveSummaryCard,
  PerformanceViewDto,
  ViewBlockSource,
} from '@aramis/shared/schemas';
import { compareMetricScores, isLowerBetterMetric } from '@aramis/shared';
import type { Run } from './run-service';

function shortRunLabel(runId: string): string {
  return runId.slice(0, 8);
}

function formatScore(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return '—';
  return value.toFixed(4);
}

function formatCount(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return '—';
  return value.toLocaleString();
}

function formatMetric(metric: string): string {
  return metric.replace(/_/g, ' ');
}

function championEntry(run: Run): { name: string; score: number | null } | null {
  if (run.model_scores && Object.keys(run.model_scores).length > 0) {
    const entries = Object.entries(run.model_scores).sort(([, a], [, b]) =>
      compareMetricScores(run.metric, a, b)
    );
    const [name, score] = entries[0];
    return { name, score };
  }

  if (run.modelFamilies.length > 0) {
    return { name: run.modelFamilies[0], score: run.best_score ?? null };
  }

  return null;
}

function card(id: string, label: string, value: string, source: ViewBlockSource, note?: string): DeepDiveSummaryCard {
  return {
    id,
    label,
    value,
    source,
    note: note ?? null,
  };
}

function block(
  id: string,
  title: string,
  source: ViewBlockSource,
  summary: string,
  details: Array<{ label: string; value: string }>,
  note?: string
): DeepDiveBlock {
  return {
    id,
    title,
    source,
    summary,
    details,
    note: note ?? null,
  };
}

function leaderboardDetails(run: Run): Array<{ label: string; value: string }> {
  return Object.entries(run.model_scores ?? {})
    .sort(([, a], [, b]) => compareMetricScores(run.metric, a, b))
    .slice(0, 5)
    .map(([name, score], index) => ({
      label: `#${index + 1} ${name}`,
      value: formatScore(score),
    }));
}

function baseSummaryCards(run: Run): DeepDiveSummaryCard[] {
  return [
    card('best_score', `Best ${formatMetric(run.metric)}`, formatScore(run.best_score), 'backend'),
    card('baseline_score', 'Baseline score', formatScore(run.baseline_score), 'backend'),
    card('holdout_score', 'Holdout score', formatScore(run.holdout_score), run.holdout_score == null ? 'unavailable' : 'backend'),
  ];
}

export function buildAccuracyViewDto(run: Run): AccuracyViewDto {
  const champion = championEntry(run);
  const averageScore = run.model_scores && Object.keys(run.model_scores).length > 0
    ? Object.values(run.model_scores).reduce((sum, value) => sum + value, 0) / Object.values(run.model_scores).length
    : null;

  return {
    page: 'accuracy',
    run_id: run.id,
    status: run.status,
    title: 'Accuracy Deep Dive',
    subtitle: `Run ${shortRunLabel(run.id)} · ${formatMetric(run.metric)}`,
    metric: run.metric,
    task_type: run.taskType,
    summary_cards: [
      card('champion_score', 'Champion score', formatScore(champion?.score), champion ? 'derived' : 'unavailable', champion?.name ?? undefined),
      card('average_score', 'Model average', formatScore(averageScore), averageScore == null ? 'unavailable' : 'derived'),
      card('train_size', 'Training rows', formatCount(run.n_train), run.n_train == null ? 'unavailable' : 'backend'),
    ],
    blocks: [
      block(
        'trajectory',
        'Training trajectory',
        run.training_history && run.training_history.length > 0 ? 'backend' : 'unavailable',
        run.training_history && run.training_history.length > 0
          ? `${run.training_history.length} iterations recorded across phases. Scores are presented under Convention P3 (negated regression metrics) to ensure higher values always indicate improvement.`
          : 'Training history is populated by ARAMIS v4+ workers and not available for this run.',
        run.training_history
          ? run.training_history.slice(-5).map((e) => ({
              label: `#${e.iteration} ${e.phase.replace('PHASE1_SCREENING', 'Screening').replace('PHASE2_CHAMPION', 'Champion').replace(/_/g, ' ')}`,
              value: `${e.score.toFixed(4)} ±${e.std.toFixed(4)}`,
            }))
          : []
      ),
      block(
        'dataset_sizes',
        'Dataset sizes',
        run.n_train != null || run.n_test != null ? 'backend' : 'unavailable',
        'Observed dataset sizes captured from backend metrics.',
        [
          { label: 'n_train', value: formatCount(run.n_train) },
          { label: 'n_test', value: formatCount(run.n_test) },
        ]
      ),
      block(
        'leaderboard_context',
        'Score context',
        run.model_scores ? 'backend' : 'unavailable',
        'Best and average scores are computed from the backend model score table.',
        [
          { label: 'Champion', value: champion?.name ?? '—' },
          { label: 'Models evaluated', value: formatCount(run.candidatesEvaluated) },
        ]
      ),
    ],
  };
}

export function buildChampionViewDto(run: Run): ChampionViewDto {
  const champion = championEntry(run);
  const baselineGap = champion?.score != null && run.baseline_score != null
    ? isLowerBetterMetric(run.metric)
      ? run.baseline_score - champion.score
      : champion.score - run.baseline_score
    : null;

  return {
    page: 'champion',
    run_id: run.id,
    status: run.status,
    title: 'Champion Deep Dive',
    subtitle: champion ? `${champion.name} · Run ${shortRunLabel(run.id)}` : `Run ${shortRunLabel(run.id)}`,
    metric: run.metric,
    task_type: run.taskType,
    summary_cards: [
      card('champion_score', 'Champion score', formatScore(champion?.score), champion ? 'backend' : 'unavailable', champion?.name ?? undefined),
      card('baseline_gap', 'Baseline gap', formatScore(baselineGap), baselineGap == null ? 'unavailable' : 'derived'),
      card('holdout_score', 'Holdout score', formatScore(run.holdout_score), run.holdout_score == null ? 'unavailable' : 'backend'),
    ],
    blocks: [
      block(
        'confusion_matrix',
        'Confusion matrix',
        'proxy',
        'No serialized confusion matrix exists in backend artifacts. Any matrix shown to the user is therefore a proxy.',
        [
          { label: 'Source', value: 'aggregate scores only' },
        ]
      ),
      block(
        'feature_explanations',
        'Feature explanations',
        'proxy',
        'The backend exposes ranked `top_features`, not SHAP explanations for the champion model.',
        [
          { label: 'Top feature', value: run.top_features?.[0]?.name ?? '—' },
          { label: 'Top delta', value: formatScore(run.top_features?.[0]?.delta_cv ?? null) },
        ]
      ),
      block(
        'champion_backend_payload',
        'Champion backend payload',
        champion ? 'backend' : 'unavailable',
        'Champion identity is derived from the backend model score payload.',
        [
          { label: 'Champion', value: champion?.name ?? '—' },
          { label: 'Metric', value: run.metric },
        ]
      ),
    ],
  };
}

export function buildPerformanceViewDto(run: Run): PerformanceViewDto {
  const leaderboard = leaderboardDetails(run);

  return {
    page: 'performance',
    run_id: run.id,
    status: run.status,
    title: 'Performance Deep Dive',
    subtitle: `Run ${shortRunLabel(run.id)} · ${formatMetric(run.metric)}`,
    metric: run.metric,
    task_type: run.taskType,
    summary_cards: [
      ...baseSummaryCards(run),
      card('confirmed_candidates', 'Passed Phase 2', formatCount(run.phase2_confirmed_count), run.phase2_confirmed_count == null ? 'unavailable' : 'backend'),
    ],
    blocks: [
      block(
        'leaderboard',
        'Leaderboard',
        run.model_scores ? 'backend' : 'unavailable',
        'The leaderboard below is taken directly from backend `model_scores`.',
        leaderboard
      ),
      block(
        'roc_curve',
        run.taskType === 'regression' ? 'Residual analysis' : 'ROC curve',
        'unavailable',
        run.taskType === 'regression'
          ? 'Backend payloads do not expose serialized residual or prediction-vs-actual coordinates.'
          : 'Backend payloads do not expose serialized ROC coordinates.',
        []
      ),
      block(
        'feature_proxy',
        'Feature importance (proxy)',
        'proxy',
        'Top feature rankings are estimated via Phase 1 delta-CV screening impact rather than global SHAP explanations for the final champion model.',
        (run.top_features ?? []).slice(0, 3).map((feature) => ({
          label: feature.name,
          value: formatScore(feature.delta_cv),
        }))
      ),
    ],
  };
}
