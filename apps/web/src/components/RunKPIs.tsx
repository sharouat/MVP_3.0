// SURFACE [S4] — RunKPIs | Criterion addressed: 1, 3
// 4 KPI cards for the /runs dashboard header (spec 3.4).
'use client';

import type { Run } from '@/lib/api/client';
import { LOWER_IS_BETTER } from '@/lib/modelName';

interface RunKPIsProps {
  runs: Run[];
  totalRuns?: number | null;
}

function isRecent(dateStr: string): boolean {
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  return new Date(dateStr).getTime() > sevenDaysAgo;
}

export function RunKPIs({ runs, totalRuns }: RunKPIsProps) {
  const active = runs.filter((r) => r.status === 'RUNNING' || r.status === 'QUEUED').length;

  // Compute best score with correct direction per metric.
  // Only show a score when all visible completed runs share the same metric — mixed
  // metrics have incomparable scores and showing Math.max would be misleading.
  const completedWithScore = runs.filter((r) => r.status === 'COMPLETED' && r.bestScore !== null);
  const metrics = [...new Set(completedWithScore.map((r) => r.metric.toLowerCase()))];
  const singleMetric = metrics.length === 1 ? metrics[0] : null;

  let bestScore: number | null = null;
  let bestMetricLabel: string | null = null;

  if (singleMetric && completedWithScore.length > 0) {
    const scores = completedWithScore.map((r) => r.bestScore as number);
    const lowerIsBetter = LOWER_IS_BETTER.includes(singleMetric);
    bestScore = lowerIsBetter ? Math.min(...scores) : Math.max(...scores);
    bestMetricLabel = singleMetric.toUpperCase();
  }

  const total = totalRuns ?? runs.length;

  const recentFailed = runs.filter(
    (r) => r.status === 'FAILED' && isRecent(r.createdAt)
  ).length;

  return (
    <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
      {/* KPI 1 — Active runs */}
      <div className="bg-primary-container/20 rounded-xl p-4">
        <dd className="text-3xl font-bold text-primary">{active}</dd>
        <dt className="text-sm text-on-surface-variant/60 mt-1">Active runs</dt>
      </div>

      {/* KPI 2 — Best score */}
      <div className={`rounded-xl p-4 ${bestScore !== null ? 'bg-tertiary/10' : 'bg-surface-container-high'}`}>
        <dd className={`text-3xl font-bold ${bestScore !== null ? 'text-tertiary' : 'text-on-surface-variant/60'}`}>
          {bestScore !== null ? bestScore.toFixed(4) : '—'}
        </dd>
        <dt className={`text-sm mt-1 ${bestScore !== null ? 'text-tertiary/70' : 'text-on-surface-variant/40'}`}>
          {bestMetricLabel ? `Best ${bestMetricLabel}` : 'Best score'}
        </dt>
      </div>

      {/* KPI 3 — Total */}
      <div className="bg-surface-container-low rounded-xl p-4">
        <dd className="text-3xl font-bold text-on-surface">{total}</dd>
        <dt className="text-sm text-on-surface-variant/60 mt-1">Total runs</dt>
      </div>

      {/* KPI 4 — Recent failures */}
      <div className={`rounded-xl p-4 ${recentFailed > 0 ? 'bg-error/10' : 'bg-surface-container-high'}`}>
        <dd className={`text-3xl font-bold ${recentFailed > 0 ? 'text-error' : 'text-on-surface-variant/60'}`}>
          {recentFailed}
        </dd>
        <dt className={`text-sm mt-1 ${recentFailed > 0 ? 'text-error/70' : 'text-on-surface-variant/40'}`}>
          Failed (7 days)
        </dt>
      </div>
    </dl>
  );
}
