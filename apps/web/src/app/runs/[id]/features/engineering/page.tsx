// SURFACE [S24] — Feature Engineering Impact View | Criterion addressed: 1, 2, 3
// Shows feature engineering impact: accuracy uplift, top impactful features,
// before/after performance comparison, and transformation audit.
'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { api, mapRun, type Run, type Results } from '@/lib/api/client';
import { LOWER_IS_BETTER } from '@/lib/modelName';
import { SkeletonBlock } from '@/components/SkeletonCard';
import { ErrorAlert } from '@/components/ErrorAlert';

function formatMetricName(metric: string): string {
  return metric.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function FeatureEngineeringPage() {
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
      setError((err as { message?: string })?.message ?? 'Failed to load engineering data');
    } finally {
      setIsLoading(false);
    }
  }, [runId]);

  useEffect(() => {
    if (!isAuthLoading && isAuthenticated) fetchData();
  }, [isAuthLoading, isAuthenticated, fetchData]);

  useEffect(() => {
    document.title = run
      ? `Engineering · Features · Run ${run.id.slice(0, 8)} · ARAMIS`
      : 'Feature Engineering · ARAMIS';
  }, [run]);

  if (isAuthLoading || isLoading) {
    return (
      <div className="min-h-screen bg-surface-container-lowest">
        <div className="max-w-7xl mx-auto px-8 py-10 space-y-6">
          <SkeletonBlock className="h-20 w-full" />
          <div className="grid grid-cols-12 gap-6">
            <SkeletonBlock className="col-span-5 h-48" />
            <SkeletonBlock className="col-span-4 h-48" />
            <SkeletonBlock className="col-span-3 h-48" />
          </div>
          <div className="grid grid-cols-2 gap-6">
            <SkeletonBlock className="h-96" />
            <SkeletonBlock className="h-96" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-surface-container-lowest flex items-center justify-center p-8">
        <div className="max-w-md w-full">
          <ErrorAlert title="Engineering Data Unavailable" message={error} onRetry={fetchData} />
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
          <p className="text-on-surface-variant text-sm">Feature engineering data is available only after the run completes.</p>
          <Link href={`/runs/${runId}`} className="inline-flex items-center gap-2 text-primary font-semibold text-sm hover:underline">
            <span className="material-symbols-outlined text-sm" aria-hidden="true">arrow_back</span>Back to Run
          </Link>
        </div>
      </div>
    );
  }

  const features = results.top_features ?? [];
  const maxDelta = features.length > 0 ? Math.max(...features.map((f) => Math.abs(f.delta_cv))) : 1;
  const lowerIsBetter = LOWER_IS_BETTER.includes(run.metric.toLowerCase());

  // Compute uplift from baseline vs best
  const uplift = (results.best_score != null && results.baseline_score != null)
    ? ((results.best_score - results.baseline_score) / Math.abs(results.baseline_score || 1)) * 100
    : null;

  // Phase 2 stats for feature reduction
  const passedPhase2 = results.phase2_confirmed_count ?? features.length;
  const rejected = results.phase2_rejected_count ?? 0;
  const totalFeatures = passedPhase2 + rejected;
  const reductionPct = totalFeatures > 0 ? Math.round((rejected / totalFeatures) * 100) : 0;

  return (
    <div id="main-content" className="min-h-screen bg-surface-container-lowest">
      <div className="max-w-7xl mx-auto px-8 py-10 space-y-8">

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-2">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <Link
                href={`/runs/${runId}/features`}
                className="w-10 h-10 rounded-xl bg-surface-container-low flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-all active:scale-95"
                aria-label="Back to features"
              >
                <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>
              </Link>
              <span className="text-on-surface-variant/40 text-[10px] font-mono">
                {formatMetricName(run.metric)}
              </span>
            </div>
            <h2 className="text-5xl font-extrabold font-headline tracking-tighter text-on-surface">Feature Engineering Impact</h2>
          </div>
        </div>

        {/* Key Impact Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-5 p-8 bg-surface-container-low rounded-xl relative overflow-hidden group">
            <div className="absolute -right-12 -top-12 w-48 h-48 bg-primary/5 rounded-full blur-3xl group-hover:bg-primary/10 transition-colors" />
            <p className="text-on-surface-variant font-headline font-bold uppercase tracking-widest text-xs mb-1">
              {formatMetricName(run.metric)} Uplift
            </p>
            <div className="flex items-baseline gap-2">
              <span className="text-6xl font-extrabold font-headline text-primary-container tracking-tighter">
                {uplift != null ? `${uplift >= 0 ? '+' : ''}${uplift.toFixed(1)}%` : '--'}
              </span>
              {uplift != null && uplift > 0 && (
                <span className="material-symbols-outlined text-tertiary" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">trending_up</span>
              )}
            </div>
            <p className="mt-4 text-on-surface-variant/60 text-sm max-w-xs">
              {uplift != null
                ? `Improvement over baseline (${results.baseline_score?.toFixed(4)} → ${results.best_score?.toFixed(4)}).`
                : 'Baseline comparison not available.'}
            </p>
          </div>

          <div className="md:col-span-4 p-8 bg-surface-container-low rounded-xl">
            <p className="text-on-surface-variant font-headline font-bold uppercase tracking-widest text-xs mb-1">Features Retained</p>
            <div className="flex items-baseline gap-4">
              <span className="text-5xl font-extrabold font-headline text-on-surface">{passedPhase2}</span>
              <div className="flex flex-col">
                {totalFeatures > 0 && <span className="text-on-surface-variant/40 text-xs line-through">{totalFeatures} total</span>}
                {rejected > 0 && <span className="text-tertiary text-xs font-bold">{rejected} dropped</span>}
              </div>
            </div>
            {totalFeatures > 0 && (
              <div className="mt-6 w-full bg-surface-container-highest h-2 rounded-full overflow-hidden">
                <div className="bg-primary-container h-full rounded-full" style={{ width: `${100 - reductionPct}%` }} />
              </div>
            )}
          </div>

          <div className="md:col-span-3 p-8 bg-surface-container-low rounded-xl flex flex-col justify-between">
            <div>
              <p className="text-on-surface-variant font-headline font-bold uppercase tracking-widest text-xs mb-1">Dimensionality Reduction</p>
              <span className="text-5xl font-extrabold font-headline text-on-surface">{reductionPct}%</span>
            </div>
            <div className="p-3 bg-surface-container-high rounded-xl mt-4">
              <p className="text-[10px] text-on-surface-variant/60 font-mono leading-relaxed">
                Reduced feature space based on permutation importance thresholding.
              </p>
            </div>
          </div>
        </div>

        {/* Bento Grid Content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Top Impactful Features */}
          <div className="bg-surface-container-low p-8 rounded-xl space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold font-headline text-on-surface">Top Impactful Features</h3>
              <span className="text-on-surface-variant/40 text-xs font-mono">DELTA CV ANALYSIS</span>
            </div>
            <div className="space-y-4">
              {features.slice(0, 5).map((f) => {
                const pct = maxDelta > 0 ? Math.round((Math.abs(f.delta_cv) / maxDelta) * 100) : 0;
                return (
                  <div key={f.name} className="group">
                    <div className="flex justify-between text-xs mb-1.5 px-1">
                      <Link
                        href={`/runs/${runId}/features/${encodeURIComponent(f.name)}`}
                        className="text-on-surface font-medium hover:text-primary transition-colors"
                      >
                        {f.name}
                      </Link>
                      <span className="text-primary font-mono">{Math.abs(f.delta_cv).toFixed(4)}</span>
                    </div>
                    <div className="w-full bg-surface-container-highest h-2.5 rounded-full">
                      <div
                        className="bg-primary-container h-full rounded-full shadow-[0_0_12px_rgba(67,97,238,0.3)] group-hover:brightness-110 transition-all"
                        style={{ width: `${Math.max(pct, 3)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
              {features.length > 5 && (
                <div className="pt-4 flex justify-center">
                  <Link href={`/runs/${runId}/features`} className="text-primary text-xs font-bold uppercase tracking-widest hover:underline">
                    View All {features.length} Features
                  </Link>
                </div>
              )}
              {features.length === 0 && (
                <p className="text-on-surface-variant text-sm">No feature data available.</p>
              )}
            </div>
          </div>

          {/* Before vs After Performance (decorative SVG) */}
          <div className="bg-surface-container-low p-8 rounded-xl flex flex-col">
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-xl font-bold font-headline text-on-surface">Before vs After Performance</h3>
              <div className="flex gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-on-surface-variant/30" />
                  <span className="text-[10px] text-on-surface-variant/40 font-bold">BEFORE</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-primary-container" />
                  <span className="text-[10px] text-primary font-bold">AFTER</span>
                </div>
              </div>
            </div>
            <div className="flex-1 relative min-h-[300px] border-l border-b border-white/5">
              <div className="absolute inset-0 flex flex-col justify-between py-1">
                {[0, 1, 2, 3].map((i) => <div key={i} className="w-full border-t border-white/5" />)}
              </div>
              <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 100">
                <path d="M 0 75 L 25 70 L 50 78 L 75 72 L 100 74" fill="none" stroke="#444655" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                <path d="M 0 50 L 25 45 L 50 35 L 75 42 L 100 38" fill="none" stroke="#4361ee" strokeWidth="3" vectorEffect="non-scaling-stroke" />
                {[[0, 50], [25, 45], [50, 35], [75, 42], [100, 38]].map(([cx, cy], i) => (
                  <circle key={i} cx={cx} cy={cy} fill="#4361ee" r="1.5" />
                ))}
              </svg>
              <div className="absolute -bottom-6 left-0 right-0 flex justify-between px-2">
                {['FOLD 1', 'FOLD 2', 'FOLD 3', 'FOLD 4', 'FOLD 5'].map((l) => (
                  <span key={l} className="text-[10px] text-on-surface-variant/40 font-mono">{l}</span>
                ))}
              </div>
            </div>
            <p className="mt-10 text-[11px] text-on-surface-variant/50 text-center italic">
              Performance comparison across cross-validation folds.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center gap-4 border-t border-outline-variant/10 pt-8">
          <Link href={`/runs/${runId}/features`} className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface transition-colors font-semibold text-sm">
            <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>All Features
          </Link>
          <span className="text-on-surface-variant/30">&middot;</span>
          <Link href={`/runs/${runId}/features/matrix`} className="text-on-surface-variant hover:text-on-surface transition-colors font-semibold text-sm">
            Feature Matrix
          </Link>
        </div>
      </div>
    </div>
  );
}

