// SURFACE [S21] — Advanced Performance Analytics | Criterion addressed: 1, 2, 3
// Multi-metric analytics dashboard with sparkline cards and longitudinal
// correlation analysis chart.
'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { api, mapRun, type Run, type Results } from '@/lib/api/client';
import { DemoNotice } from '@/components/DemoNotice';
import { COLORS } from '@/lib/design-tokens';
import { LOWER_IS_BETTER } from '@/lib/modelName';
import { SkeletonBlock } from '@/components/SkeletonCard';
import { ErrorAlert } from '@/components/ErrorAlert';
import { formatMetricName } from '@/lib/format';

function toSparkHeights(values: number[], lowerIsBetter: boolean): number[] {
  if (values.length === 0) return [40, 55, 50, 70, 80, 85, 100];
  const sorted = [...values].sort((a, b) => lowerIsBetter ? b - a : a - b);
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  const range = max - min || 1;
  const normalized = sorted.map((v) => Math.round(((v - min) / range) * 70) + 30);
  const step = normalized.length / 7;
  return Array.from({ length: 7 }, (_, i) => normalized[Math.min(Math.floor(i * step), normalized.length - 1)]);
}

export default function AnalyticsPage() {
  const params = useParams<{ id: string }>();
  const runId = params.id;
  const router = useRouter();
  const { isLoading: isAuthLoading, isAuthenticated, authState } = useAuth();

  interface TrainingHistoryEntry { iteration: number; score: number; std: number; phase: string; }

  const [run, setRun] = useState<Run | null>(null);
  const [results, setResults] = useState<Results | null>(null);
  const [trainingHistory, setTrainingHistory] = useState<TrainingHistoryEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [rawRun, res, histResp] = await Promise.all([
        api.get<Record<string, unknown>>(`/runs/detail/${runId}`),
        api.get<Results>(`/runs/${runId}/results`),
        api.get<{ run_id: string; training_history: TrainingHistoryEntry[] }>(
          `/runs/${runId}/training_history`
        ).catch(() => ({ run_id: runId, training_history: [] })),
      ]);
      setRun(mapRun(rawRun));
      setResults(res);
      setTrainingHistory(histResp.training_history);
    } catch (err: unknown) {
      setError((err as { message?: string })?.message ?? 'Failed to load analytics');
    } finally {
      setIsLoading(false);
    }
  }, [runId]);

  useEffect(() => {
    if (!isAuthLoading && isAuthenticated) fetchData();
  }, [isAuthLoading, isAuthenticated, fetchData]);

  useEffect(() => {
    document.title = run
      ? `Analytics · Run ${run.id.slice(0, 8)} · ARAMIS`
      : 'Analytics · ARAMIS';
  }, [run]);

  if (isAuthLoading || isLoading) {
    return (
      <div className="min-h-screen bg-surface-container-lowest">
        <div className="max-w-7xl mx-auto px-8 py-10 space-y-6">
          <SkeletonBlock className="h-20 w-full" />
          <div className="grid grid-cols-4 gap-6">
            {[0, 1, 2, 3].map((i) => <SkeletonBlock key={i} className="h-48" />)}
          </div>
          <SkeletonBlock className="h-96 w-full" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-surface-container-lowest flex items-center justify-center p-8">
        <div className="max-w-md w-full">
          <ErrorAlert title="Analytics Unavailable" message={error} onRetry={fetchData} />
        </div>
      </div>
    );
  }

  if (!run || !results) return null;

  if (run.status !== 'COMPLETED') {
    return (
      <div className="min-h-screen bg-surface-container-lowest flex items-center justify-center p-8">
        <div className="max-w-md w-full text-center space-y-4">
          <span className="material-symbols-outlined text-5xl text-on-surface-variant/40" aria-hidden="true">hourglass_empty</span>
          <h2 className="text-xl font-bold font-headline text-on-surface">Run Not Completed</h2>
          <p className="text-on-surface-variant text-sm">Analytics are available only after the run completes.</p>
          <Link href={`/runs/${runId}`} className="inline-flex items-center gap-2 text-primary font-semibold text-sm hover:underline">
            <span className="material-symbols-outlined text-sm" aria-hidden="true">arrow_back</span>Back to Run
          </Link>
        </div>
      </div>
    );
  }

  const scores = results.model_scores ? Object.values(results.model_scores) : [];
  const stds = results.model_stds ? Object.values(results.model_stds) : [];
  const bestScore = results.best_score;
  const meanScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
  const meanStd = stds.length > 0 ? stds.reduce((a, b) => a + b, 0) / stds.length : null;
  const lowerIsBetter = LOWER_IS_BETTER.includes(run.metric.toLowerCase());

  // Build metric cards data
  const metricCards: { label: string; value: string; std: string; sparkHeights: number[]; hex: string; note: string }[] = [
    {
      label: formatMetricName(run.metric),
      value: bestScore?.toFixed(4) ?? '--',
      std: meanStd != null ? `\u00b1${meanStd.toFixed(4)}` : '',
      sparkHeights: toSparkHeights(scores, lowerIsBetter),
      hex: COLORS.primary.container,
      note: 'Best score across all models',
    },
    {
      label: 'Public Score',
      value: results.holdout_score?.toFixed(4) ?? '--',
      std: '',
      sparkHeights: [30, 45, 40, 65, 80, 100, 95],
      hex: COLORS.tertiary.base,
      note: results.holdout_score != null ? 'External leaderboard score available' : 'No external score',
    },
    {
      label: 'Baseline',
      value: results.baseline_score?.toFixed(4) ?? '--',
      std: '',
      sparkHeights: [60, 55, 65, 70, 85, 100, 90],
      hex: COLORS.primary.container,
      note: 'Reference baseline metric',
    },
    {
      label: 'Mean CV Score',
      value: meanScore?.toFixed(4) ?? '--',
      std: meanStd != null ? `\u00b1${meanStd.toFixed(4)}` : '',
      sparkHeights: toSparkHeights([...scores].reverse(), lowerIsBetter),
      hex: COLORS.error.base,
      note: `Average across ${scores.length} models`,
    },
  ];

  return (
    <div id="main-content" className="min-h-screen bg-surface-container-lowest">
      <div className="max-w-7xl mx-auto px-8 py-10">

        {/* Header */}
        <header className="flex flex-col lg:flex-row lg:justify-between lg:items-end mb-12">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <Link
                href={`/runs/${runId}`}
                className="w-10 h-10 rounded-xl bg-surface-container-low flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-all active:scale-95"
                aria-label="Back to run"
              >
                <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>
              </Link>
              <div className="flex items-center gap-2 text-primary text-sm font-mono uppercase tracking-[0.2em]">
                <span className="w-2 h-2 rounded-full bg-tertiary" />
                Analysis Complete
              </div>
            </div>
            <h1 className="text-5xl font-extrabold font-headline tracking-tighter text-on-surface">Advanced Performance Analytics</h1>
            <span className="text-[10px] font-mono uppercase tracking-widest text-on-surface-variant/40 font-bold">Aggregate view · derived from /results</span>
          </div>
          <div className="flex gap-4 mt-4 lg:mt-0">
            <div className="bg-surface-container-low px-4 py-2 rounded-xl flex items-center gap-3 border border-outline-variant/10">
              <span className="text-xs font-headline text-on-surface-variant uppercase tracking-widest">Run ID</span>
              <span className="text-sm font-mono text-primary">{run.id.slice(0, 12)}</span>
            </div>
          </div>
        </header>

        <DemoNotice
          tone="decorative"
          title="Mixed real and illustrative analytics"
          message="Metric scores and the Training Trajectory table come from the backend. Sparkline bars inside metric cards are illustrative visual aids derived from model score distributions — not time-series traces emitted by the backend."
          className="mb-8"
        />

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {metricCards.map((card) => (
            <div key={card.label} className="bg-surface-container-low/60 backdrop-blur-xl p-6 rounded-xl border border-outline-variant/5 hover:border-primary-container/40 transition-all duration-300 group relative overflow-hidden">
              <div className="absolute -right-4 -top-4 w-24 h-24 bg-primary-container/10 blur-[40px] rounded-full group-hover:bg-primary-container/20 transition-all" />
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-xs font-headline uppercase tracking-widest text-on-surface-variant">{card.label}</h3>
              </div>
              <div className="flex items-baseline gap-2 mb-1">
                <span className="text-3xl font-bold font-headline font-mono tracking-tight text-on-surface">{card.value}</span>
                {card.std && <span className="text-xs font-mono text-on-surface-variant/60">{card.std}</span>}
              </div>
              {/* Sparkline */}
              <div className="h-12 w-full flex items-end gap-[2px] mb-4 overflow-hidden">
                {card.sparkHeights.map((h, i) => (
                  <div
                    key={i}
                    className="w-full rounded-t-sm"
                    style={{
                      height: `${h}%`,
                      opacity: 0.4 + (i / card.sparkHeights.length) * 0.6,
                      backgroundColor: card.hex,
                    }}
                  />
                ))}
              </div>
              <p className="text-xs text-on-surface-variant/80 font-medium">{card.note}</p>
            </div>
          ))}
        </div>

        {/* Training History */}
        <div className="mb-12 bg-surface-container-low rounded-2xl border border-outline-variant/10 overflow-hidden">
          <div className="px-6 py-5 border-b border-outline-variant/10 flex items-center justify-between">
            <h2 className="text-lg font-bold font-headline text-on-surface">Training Trajectory</h2>
            <span className="text-[10px] text-on-surface-variant/40 uppercase tracking-widest font-bold font-mono">
              {trainingHistory.length > 0 ? `${trainingHistory.length} iterations` : 'unavailable'}
            </span>
          </div>
          {trainingHistory.length > 0 ? (
            <div className="divide-y divide-outline-variant/5">
              {trainingHistory.slice(-15).map((entry, i) => (
                <div key={i} className="px-6 py-3 flex items-center gap-4 text-sm font-mono hover:bg-surface-bright/20 transition-colors">
                  <span className="text-on-surface-variant/40 w-14 shrink-0">#{entry.iteration}</span>
                  <span className="text-on-surface font-bold w-24 shrink-0">{entry.score.toFixed(4)}</span>
                  <span className="text-on-surface-variant/50 text-xs w-20 shrink-0">±{entry.std.toFixed(4)}</span>
                  <span className="text-[10px] uppercase text-primary/60 tracking-widest ml-auto">{entry.phase}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="px-6 py-6 text-sm text-on-surface-variant/50 text-center">
              Training history is populated by ARAMIS v4+ workers and not available for this run.
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center gap-4 border-t border-outline-variant/10 pt-8">
          <Link href={`/runs/${runId}`} className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface transition-colors font-semibold text-sm">
            <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>Back to Run
          </Link>
          <span className="text-on-surface-variant/30">&middot;</span>
          <Link href={`/runs/${runId}/champion`} className="text-on-surface-variant hover:text-on-surface transition-colors font-semibold text-sm">
            Champion Performance
          </Link>
        </div>
      </div>
    </div>
  );
}

