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
import { LOWER_IS_BETTER } from '@/lib/modelName';
import { SkeletonBlock } from '@/components/SkeletonCard';
import { ErrorAlert } from '@/components/ErrorAlert';

function formatMetricName(metric: string): string {
  return metric.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function AnalyticsPage() {
  const params = useParams<{ id: string }>();
  const runId = params.id;
  const router = useRouter();
  const { isLoading: isAuthLoading, isAuthenticated, authState } = useAuth();

  const [run, setRun] = useState<Run | null>(null);
  const [results, setResults] = useState<Results | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [rawRun, res] = await Promise.all([
        api.get<Record<string, unknown>>(`/runs/detail/${runId}`),
        api.get<Results>(`/runs/${runId}/results`),
      ]);
      setRun(mapRun(rawRun));
      setResults(res);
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
  const metricCards: { label: string; value: string; std: string; sparkHeights: number[]; color: string; note: string }[] = [
    {
      label: formatMetricName(run.metric),
      value: bestScore?.toFixed(4) ?? '--',
      std: meanStd != null ? `\u00b1${meanStd.toFixed(4)}` : '',
      sparkHeights: [40, 60, 50, 75, 85, 80, 100],
      color: 'primary-container',
      note: 'Best score across all models',
    },
    {
      label: 'Public Score',
      value: results.holdout_score?.toFixed(4) ?? '--',
      std: '',
      sparkHeights: [30, 45, 40, 65, 80, 100, 95],
      color: 'tertiary',
      note: results.holdout_score != null ? 'External leaderboard score available' : 'No external score',
    },
    {
      label: 'Baseline',
      value: results.baseline_score?.toFixed(4) ?? '--',
      std: '',
      sparkHeights: [60, 55, 65, 70, 85, 100, 90],
      color: 'primary-container',
      note: 'Reference baseline metric',
    },
    {
      label: 'Mean CV Score',
      value: meanScore?.toFixed(4) ?? '--',
      std: meanStd != null ? `\u00b1${meanStd.toFixed(4)}` : '',
      sparkHeights: [80, 70, 60, 50, 45, 40, 35],
      color: 'error',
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
          message="Metric values on this page come from the backend results payload. Sparklines and the longitudinal chart below are illustrative visual aids, not traces emitted by the backend."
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
                  <div key={i} className={`bg-${card.color}/${Math.round(40 + (i / card.sparkHeights.length) * 60)} h-[${h}%] w-full rounded-t-sm`} style={{ height: `${h}%`, opacity: 0.4 + (i / card.sparkHeights.length) * 0.6 }} />
                ))}
              </div>
              <p className="text-xs text-on-surface-variant/80 font-medium">{card.note}</p>
            </div>
          ))}
        </div>

        {/* Longitudinal Correlation Analysis */}
        <section className="bg-surface-container-low/60 backdrop-blur-xl rounded-2xl overflow-hidden border border-outline-variant/10 shadow-2xl mb-10">
          <div className="p-8 border-b border-outline-variant/10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-surface-container-low/50">
            <div>
              <h2 className="text-xl font-bold font-headline text-on-surface">Longitudinal Correlation Analysis</h2>
              <p className="text-sm text-on-surface-variant">Multi-metric drift and alignment over training epochs</p>
            </div>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-primary-container" />
                <span className="text-xs font-headline uppercase tracking-wider text-on-surface-variant">{formatMetricName(run.metric)}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-tertiary" />
                <span className="text-xs font-headline uppercase tracking-wider text-on-surface-variant">Public score</span>
              </div>
            </div>
          </div>
          {/* Chart */}
          <div className="p-8 aspect-[21/9] relative flex items-end justify-between gap-4 bg-surface-container-lowest">
            <div className="absolute inset-x-8 inset-y-12 flex items-end">
              <svg className="w-full h-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 1000 400">
                <defs>
                  <linearGradient id="gradAcc" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#4361ee" stopOpacity="0.2" />
                    <stop offset="100%" stopColor="#4361ee" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d="M0,320 Q100,280 200,300 T400,220 T600,180 T800,120 T1000,80" fill="none" stroke="#4361ee" strokeLinecap="round" strokeWidth="3" />
                <path d="M0,320 Q100,280 200,300 T400,220 T600,180 T800,120 T1000,80 L1000,400 L0,400 Z" fill="url(#gradAcc)" />
                <path d="M0,350 Q120,330 240,310 T480,260 T720,200 T960,150" fill="none" stroke="#4edea3" strokeDasharray="8,4" strokeLinecap="round" strokeWidth="2" />
                <circle cx="800" cy="120" fill="#4361ee" r="4" />
                <circle cx="960" cy="150" fill="#4edea3" r="4" />
              </svg>
            </div>
            {/* Y-Axis Labels */}
            <div className="absolute left-4 h-full flex flex-col justify-between text-[10px] font-mono text-on-surface-variant/40 py-12">
              <span>1.00</span><span>0.75</span><span>0.50</span><span>0.25</span><span>0.00</span>
            </div>
            {/* X-Axis Labels */}
            <div className="w-full flex justify-between pt-4 border-t border-outline-variant/10 font-mono text-[10px] text-on-surface-variant/40">
              <span>Epoch 0</span><span>20</span><span>40</span><span>60</span><span>80</span><span>100</span>
            </div>
          </div>

          {/* Insights Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-0 border-t border-outline-variant/10">
            <InsightCell icon="trending_up" iconColor="text-primary-container" title="Performance Delta" description={bestScore != null && results.baseline_score != null ? `${lowerIsBetter ? '' : '+'}${(bestScore - results.baseline_score).toFixed(4)} improvement over baseline.` : 'Baseline comparison not available.'} />
            <InsightCell icon="speed" iconColor="text-tertiary" title="Candidates Evaluated" description={`${results.candidates_evaluated ?? '--'} model candidates evaluated during the run.`} border />
            <InsightCell icon="warning" iconColor="text-error" title="Diagnostics" description={results.diagnostics ? `${results.diagnostics.excluded_count} candidates excluded.` : 'No diagnostic data available.'} border />
          </div>
        </section>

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

function InsightCell({ icon, iconColor, title, description, border }: {
  icon: string; iconColor: string; title: string; description: string; border?: boolean;
}) {
  return (
    <div className={`p-6 ${border ? 'border-l border-outline-variant/10' : ''} hover:bg-surface-container-high transition-all`}>
      <div className="flex items-center gap-2 mb-3">
        <span className={`material-symbols-outlined ${iconColor} text-lg`} aria-hidden="true">{icon}</span>
        <h4 className="text-sm font-bold font-headline uppercase tracking-wider text-on-surface">{title}</h4>
      </div>
      <p className="text-xs text-on-surface-variant leading-relaxed">{description}</p>
    </div>
  );
}

