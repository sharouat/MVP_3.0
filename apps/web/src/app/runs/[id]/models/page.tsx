// SURFACE [S19] — Model Comparison Dashboard | Criterion addressed: 1, 2, 3
// Displays all evaluated models for a completed run with metric matrix,
// ROC visualization (decorative SVG), and model highlight cards.
'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { api, mapRun, type Run, type Results } from '@/lib/api/client';
import { getChampionFromResults } from '@/lib/champion';
import { normaliseModelKey, LOWER_IS_BETTER } from '@/lib/modelName';
import { metricScoreBarPercent } from '@/lib/scoreDisplay';
import { StatusBadge } from '@/components/StatusBadge';
import { SkeletonBlock } from '@/components/SkeletonCard';
import { ErrorAlert } from '@/components/ErrorAlert';
import { DemoNotice } from '@/components/DemoNotice';

// ── Model icon mapping ──────────────────────────────────────────────────────
const MODEL_ICONS: Record<string, string> = {
  xgboost: 'forest',
  lightgbm: 'energy_savings_leaf',
  catboost: 'pets',
  random_forest: 'park',
  extra_trees: 'nature',
  ridge: 'show_chart',
  lasso: 'trending_down',
  elastic_net: 'cable',
  svm: 'scatter_plot',
  knn: 'hub',
  neural_net: 'psychology',
  linear: 'timeline',
};

// Colors for ROC legend and highlight cards (cycle)
const MODEL_COLORS = [
  { dot: 'bg-tertiary', stroke: '#4edea3', border: 'border-tertiary/30', iconBg: 'bg-tertiary/10', iconText: 'text-tertiary', barBg: 'bg-tertiary' },
  { dot: 'bg-primary-container', stroke: '#4361EE', border: 'border-primary-container/30', iconBg: 'bg-primary-container/10', iconText: 'text-primary-container', barBg: 'bg-primary-container' },
  { dot: 'bg-primary/40', stroke: '#bac3ff', border: 'border-outline-variant/30', iconBg: 'bg-outline-variant/10', iconText: 'text-on-surface-variant', barBg: 'bg-primary' },
  { dot: 'bg-secondary', stroke: '#b9c8de', border: 'border-secondary/30', iconBg: 'bg-secondary/10', iconText: 'text-secondary', barBg: 'bg-secondary' },
  { dot: 'bg-error', stroke: '#ffb4ab', border: 'border-error/30', iconBg: 'bg-error/10', iconText: 'text-error', barBg: 'bg-error' },
];

interface ModelEntry {
  key: string;        // raw key from model_scores (slug)
  name: string;       // human-readable
  score: number;
  std: number | null;
  rank: number;       // 1-based
  isChampion: boolean;
  colorIdx: number;
}

export default function ModelComparisonPage() {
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
      const [rawRun, rawResults] = await Promise.all([
        api.get<Record<string, unknown>>(`/runs/detail/${runId}`),
        api.get<Results>(`/runs/${runId}/results`),
      ]);
      setRun(mapRun(rawRun));
      setResults(rawResults);
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message ?? 'Failed to load model data';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [runId]);

  useEffect(() => {
    if (!isAuthLoading && isAuthenticated) fetchData();
  }, [isAuthLoading, isAuthenticated, fetchData]);

  useEffect(() => {
    document.title = run
      ? `Models · Run ${run.id.slice(0, 8)} · ARAMIS`
      : 'Model Comparison · ARAMIS';
  }, [run]);

  // ── Loading ───────────────────────────────────────────────────────────────
  if (isAuthLoading || isLoading) {
    return (
      <div className="min-h-screen bg-surface-container-lowest">
        <div className="max-w-7xl mx-auto px-8 py-10 space-y-6">
          <SkeletonBlock className="h-24 w-full" />
          <div className="flex gap-4"><SkeletonBlock className="h-10 w-40" /><SkeletonBlock className="h-10 w-40" /><SkeletonBlock className="h-10 w-40" /></div>
          <div className="grid grid-cols-12 gap-8">
            <SkeletonBlock className="col-span-8 h-96" />
            <SkeletonBlock className="col-span-4 h-96" />
          </div>
          <div className="grid grid-cols-3 gap-6">
            <SkeletonBlock className="h-48" /><SkeletonBlock className="h-48" /><SkeletonBlock className="h-48" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-surface-container-lowest flex items-center justify-center p-8">
        <div className="max-w-md w-full">
          <ErrorAlert title="Model Data Unavailable" message={error} onRetry={fetchData} />
        </div>
      </div>
    );
  }

  if (!run || !results) return null;

  // ── COMPLETED guard ───────────────────────────────────────────────────────
  if (run.status !== 'COMPLETED') {
    return (
      <div className="min-h-screen bg-surface-container-lowest flex items-center justify-center p-8">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-surface-container-high flex items-center justify-center">
            <span className="material-symbols-outlined text-3xl text-on-surface-variant">hourglass_top</span>
          </div>
          <h2 className="text-2xl font-bold font-headline text-on-surface">Run Not Completed</h2>
          <p className="text-on-surface-variant">Model comparison is only available once the run has completed.</p>
          <StatusBadge status={run.status} />
          <Link href={`/runs/${runId}`} className="inline-flex items-center gap-2 text-primary hover:underline text-sm font-semibold mt-4">
            <span className="material-symbols-outlined text-sm">arrow_back</span>
            Back to Run
          </Link>
        </div>
      </div>
    );
  }

  // ── Derived: build sorted model list ──────────────────────────────────────
  const champion = getChampionFromResults(results, run.metric);
  const lowerIsBetter = LOWER_IS_BETTER.includes(run.metric.toLowerCase());
  const modelScores = results.model_scores ?? {};
  const modelStds = results.model_stds ?? {};

  const models: ModelEntry[] = Object.entries(modelScores)
    .sort(([, a], [, b]) => lowerIsBetter ? a - b : b - a)
    .map(([key, score], i) => ({
      key,
      name: normaliseModelKey(key),
      score,
      std: modelStds[key] ?? null,
      rank: i + 1,
      isChampion: champion != null && score === champion.score,
      colorIdx: i % MODEL_COLORS.length,
    }));

  const scoreValues = models.map((m) => m.score);

  // Top 3 for highlight cards
  const topModels = models.slice(0, 3);
  const highlightLabels = ['Champion', 'Runner-up', 'Third Place'];
  const highlightIcons = ['insights', 'speed', 'science'];

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div id="main-content" className="min-h-screen bg-surface-container-lowest">
      <div className="max-w-7xl mx-auto px-8 py-10">

        {/* ── Header ─────────────────────────────────────────────────────── */}
        <section className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
          <div className="space-y-1">
            <div className="flex items-center gap-3 mb-2">
              <Link
                href={`/runs/${runId}`}
                className="w-10 h-10 rounded-xl bg-surface-container-low flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-all active:scale-95"
                aria-label="Back to run"
              >
                <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>
              </Link>
              <p className="text-primary font-mono text-xs tracking-widest uppercase">Run #{runId.slice(0, 8)}</p>
            </div>
            <h1 className="text-5xl font-extrabold tracking-tight font-headline text-on-surface">Compare Models</h1>
            <p className="text-on-surface-variant/60 text-sm mt-1">
              {models.length} model{models.length !== 1 ? 's' : ''} evaluated &middot; Metric: <span className="font-mono text-primary">{run.metric}</span>
            </p>
          </div>
        </section>

        <DemoNotice
          tone="decorative"
          title="Illustrative model comparison"
          message="The ranking table and scores come from backend results. The ROC visualization and highlight storytelling on this page are illustrative only."
          className="mb-8"
        />

        {/* ── Model Chips ────────────────────────────────────────────────── */}
        <section className="mb-12 overflow-x-auto pb-4 flex gap-4">
          {models.map((m) => {
            const color = MODEL_COLORS[m.colorIdx];
            return (
              <Link
                key={m.key}
                href={`/runs/${runId}/models/${encodeURIComponent(m.key)}`}
                className="flex-none flex items-center bg-surface-container-low border border-primary/20 pl-4 pr-4 py-2 rounded-full gap-3 hover:bg-surface-container transition-colors"
              >
                <span className={`w-2.5 h-2.5 rounded-full ${color.dot}`} />
                <span className="text-primary font-semibold text-sm">{m.name}</span>
                {m.isChampion && (
                  <span className="material-symbols-outlined text-tertiary text-sm" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">stars</span>
                )}
              </Link>
            );
          })}
        </section>

        {/* ── Bento Grid ─────────────────────────────────────────────────── */}
        <div className="grid grid-cols-12 gap-8">

          {/* ── Model Leaderboard Table (8-col) ────────────────────────────── */}
          <div className="col-span-12 lg:col-span-8 bg-surface-container-low rounded-xl p-8">
            <h2 className="text-xl font-bold font-headline mb-8 text-on-surface-variant/80">Model Leaderboard</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-on-surface-variant/60 uppercase text-[10px] tracking-widest font-bold">
                    <th className="pb-4 px-4">Rank</th>
                    <th className="pb-4 px-4">Model</th>
                    <th className="pb-4 px-4">CV Score</th>
                    <th className="pb-4 px-4">Std Dev</th>
                    <th className="pb-4 px-4">Score Bar</th>
                    <th className="pb-4 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  {models.map((m) => {
                    const icon = MODEL_ICONS[m.key.toLowerCase()] ?? MODEL_ICONS[m.key.split('_')[0]?.toLowerCase()] ?? 'science';
                    const barPct = metricScoreBarPercent(run.metric, m.score, scoreValues);
                    return (
                      <tr key={m.key} className="group hover:bg-surface-bright/20 transition-colors">
                        <td className="bg-surface-container-high/40 rounded-l-xl p-4 font-mono text-on-surface-variant/60">
                          #{m.rank}
                        </td>
                        <td className="p-4">
                          <Link
                            href={`/runs/${runId}/models/${encodeURIComponent(m.key)}`}
                            className="flex items-center gap-3 hover:text-primary transition-colors"
                          >
                            <span className="material-symbols-outlined text-lg text-primary" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">{icon}</span>
                            <span className="font-semibold">{m.name}</span>
                          </Link>
                        </td>
                        <td className="p-4 font-mono">
                          <span className={m.isChampion ? 'text-tertiary' : ''}>
                            {m.score.toFixed(5)}
                          </span>
                          {m.isChampion && (
                            <span className="material-symbols-outlined text-tertiary text-xs align-middle ml-1" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">stars</span>
                          )}
                        </td>
                        <td className="p-4 font-mono text-on-surface-variant/60">
                          {m.std != null ? `±${m.std.toFixed(5)}` : '--'}
                        </td>
                        <td className="p-4 w-32">
                          <div className="w-full bg-surface-container-highest h-2 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${m.isChampion ? 'bg-tertiary' : 'bg-primary-container/60'}`}
                              style={{ width: `${barPct}%` }}
                            />
                          </div>
                        </td>
                        <td className="bg-surface-container-high/40 rounded-r-xl p-4">
                          {m.isChampion ? (
                            <span className="px-2 py-0.5 bg-tertiary/10 text-tertiary text-[10px] rounded-full font-bold">CHAMPION</span>
                          ) : (
                            <span className="px-2 py-0.5 bg-on-surface-variant/10 text-on-surface-variant/60 text-[10px] rounded-full">EVALUATED</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {models.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-on-surface-variant/60">No model scores available.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* ── ROC Analysis (4-col, decorative SVG) ───────────────────────── */}
          <div className="col-span-12 lg:col-span-4 space-y-8">
            <div className="bg-surface-container-low rounded-xl p-6 h-full flex flex-col">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-bold font-headline">Score Distribution</h2>
                <span className="material-symbols-outlined text-on-surface-variant/40" aria-hidden="true">info</span>
              </div>

              {/* ROC-like decorative SVG */}
              <div className="flex-grow relative min-h-[300px] flex items-center justify-center bg-surface-container-lowest rounded-lg border border-outline-variant/10">
                <div className="absolute inset-0 p-6 flex flex-col justify-end">
                  <div className="w-full h-full border-l border-b border-outline-variant/30 relative overflow-hidden">
                    <svg className="w-full h-full absolute inset-0" viewBox="0 0 100 100" preserveAspectRatio="none">
                      <line x1="0" y1="100" x2="100" y2="0" stroke="white" strokeDasharray="4" strokeWidth="0.5" opacity="0.2" />
                      {models.slice(0, 3).map((m, i) => {
                        const color = MODEL_COLORS[m.colorIdx];
                        const q = 5 + i * 8; // curve curvature
                        return (
                          <path
                            key={m.key}
                            d={`M 0 100 Q ${q} ${q}, 100 0`}
                            fill="none"
                            stroke={color.stroke}
                            strokeWidth={i === 0 ? '3' : '2'}
                            opacity={i === 0 ? 1 : 0.5}
                            strokeDasharray={i > 0 ? '2' : undefined}
                          />
                        );
                      })}
                    </svg>
                  </div>
                </div>
                <div className="text-[10px] text-on-surface-variant/40 absolute bottom-2 right-4">False Positive Rate</div>
                <div className="text-[10px] text-on-surface-variant/40 absolute top-4 left-[-20px] -rotate-90 origin-bottom-left">True Positive Rate</div>
              </div>

              {/* Legend */}
              <div className="mt-6 space-y-3">
                {models.slice(0, 5).map((m) => {
                  const color = MODEL_COLORS[m.colorIdx];
                  return (
                    <div key={m.key} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <div className={`w-3 h-3 rounded-full ${color.dot}`} />
                        <span className="font-medium">{m.name}</span>
                      </div>
                      <span className="font-mono opacity-60">{m.score.toFixed(4)}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ── Model Highlight Cards (3-col bottom row) ───────────────────── */}
          {topModels.length > 0 && (
            <div className="col-span-12 grid grid-cols-1 md:grid-cols-3 gap-6">
              {topModels.map((m, i) => {
                const color = MODEL_COLORS[m.colorIdx];
                const barPct = metricScoreBarPercent(run.metric, m.score, scoreValues);
                return (
                  <Link
                    key={m.key}
                    href={`/runs/${runId}/models/${encodeURIComponent(m.key)}`}
                    className={`bg-surface-container-low rounded-xl p-6 border-t-2 ${color.border} hover:bg-surface-container transition-all group`}
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <p className="text-[10px] uppercase tracking-widest text-on-surface-variant font-bold">
                          {i === 0 ? 'Champion' : highlightLabels[i]}
                        </p>
                        <h3 className="text-xl font-bold font-headline group-hover:text-primary transition-colors">{m.name}</h3>
                      </div>
                      <div className={`${color.iconBg} p-2 rounded-lg`}>
                        <span className={`material-symbols-outlined ${color.iconText}`} aria-hidden="true">{highlightIcons[i]}</span>
                      </div>
                    </div>
                    <p className="text-sm text-on-surface-variant leading-relaxed mb-6">
                      {run.metric}: <span className="font-mono font-bold text-on-surface">{m.score.toFixed(5)}</span>
                      {m.std != null && <span className="text-on-surface-variant/60"> (±{m.std.toFixed(5)})</span>}
                    </p>
                    <div className="h-2 w-full bg-surface-container-highest rounded-full overflow-hidden">
                      <div className={`h-full ${color.barBg} rounded-full`} style={{ width: `${barPct}%` }} />
                    </div>
                    <div className="flex justify-between mt-2 text-[10px] font-mono text-on-surface-variant/60">
                      <span>SCORE</span>
                      <span>{m.score.toFixed(4)}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* ── Footer ─────────────────────────────────────────────────────── */}
        <footer className="mt-12 border-t border-outline-variant/10 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-4 text-xs text-on-surface-variant/60">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-tertiary" />
                Completed
              </span>
              <span>&middot;</span>
              <span>Dataset: {run.trainDatasetName ?? 'Unknown'}</span>
              <span>&middot;</span>
              <span>Candidates: {results.candidates_evaluated ?? models.length}</span>
            </div>
            <Link href={`/runs/${runId}`} className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface transition-colors font-semibold text-sm">
              <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>
              Back to Run
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}

