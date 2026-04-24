// SURFACE [S25] — Feature Influence Matrix | Criterion addressed: 1, 2, 3
// Table-centric view of feature influence with importance bars, data types,
// direction indicators, and clickable rows to individual feature detail.
'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { api, mapRun, type Run, type Results } from '@/lib/api/client';
import { SkeletonBlock } from '@/components/SkeletonCard';
import { ErrorAlert } from '@/components/ErrorAlert';

function formatMetricName(metric: string): string {
  return metric.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function FeatureMatrixPage() {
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
      setError((err as { message?: string })?.message ?? 'Failed to load feature matrix');
    } finally {
      setIsLoading(false);
    }
  }, [runId]);

  useEffect(() => {
    if (!isAuthLoading && isAuthenticated) fetchData();
  }, [isAuthLoading, isAuthenticated, fetchData]);

  useEffect(() => {
    document.title = run
      ? `Feature Matrix · Run ${run.id.slice(0, 8)} · ARAMIS`
      : 'Feature Matrix · ARAMIS';
  }, [run]);

  if (isAuthLoading || isLoading) {
    return (
      <div className="min-h-screen bg-surface-container-lowest">
        <div className="max-w-7xl mx-auto px-8 py-10 space-y-6">
          <SkeletonBlock className="h-20 w-full" />
          <SkeletonBlock className="h-96 w-full" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-surface-container-lowest flex items-center justify-center p-8">
        <div className="max-w-md w-full">
          <ErrorAlert title="Feature Matrix Unavailable" message={error} onRetry={fetchData} />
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
          <p className="text-on-surface-variant text-sm">Feature matrix is available only after the run completes.</p>
          <Link href={`/runs/${runId}`} className="inline-flex items-center gap-2 text-primary font-semibold text-sm hover:underline">
            <span className="material-symbols-outlined text-sm" aria-hidden="true">arrow_back</span>Back to Run
          </Link>
        </div>
      </div>
    );
  }

  const features = results.top_features ?? [];
  const maxDelta = features.length > 0 ? Math.max(...features.map((f) => Math.abs(f.delta_cv))) : 1;

  // Model confidence approximation from best_score
  const confidence = results.best_score != null ? (results.best_score * 100).toFixed(2) : null;

  return (
    <div id="main-content" className="min-h-screen bg-surface-container-lowest">
      <div className="max-w-7xl mx-auto px-8 py-10">

        {/* Page Header */}
        <div className="mb-12 flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6">
          <div className="space-y-1">
            <div className="flex items-center gap-3 mb-2">
              <Link
                href={`/runs/${runId}/features`}
                className="w-10 h-10 rounded-xl bg-surface-container-low flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-all active:scale-95"
                aria-label="Back to features"
              >
                <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>
              </Link>
            </div>
            <h2 className="text-4xl font-extrabold font-headline tracking-tight text-on-surface">Feature Influence Matrix</h2>
            <p className="text-on-surface-variant/70 text-lg max-w-2xl font-light">
              Coefficient variance and local interpretability of features on {formatMetricName(run.metric)}.
            </p>
          </div>
          {confidence && (
            <div className="flex items-center gap-3 bg-surface-container-low p-4 rounded-xl">
              <div className="text-right">
                <p className="text-xs uppercase tracking-widest text-on-surface-variant/50 font-bold">Model Confidence</p>
                <p className="text-2xl font-mono font-bold text-tertiary">{confidence}%</p>
              </div>
              <div className="w-12 h-12 flex items-center justify-center bg-tertiary/10 rounded-full">
                <span className="material-symbols-outlined text-tertiary" aria-hidden="true">bolt</span>
              </div>
            </div>
          )}
        </div>

        {/* Feature Table Card */}
        <div className="bg-surface-container-low/60 backdrop-blur-xl rounded-2xl overflow-hidden border border-outline-variant/10 shadow-2xl">
          {features.length === 0 ? (
            <div className="p-8 text-on-surface-variant text-sm">No feature data available for this run.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-separate border-spacing-y-2 px-6 py-4">
                <thead className="text-on-surface-variant/50 text-[10px] uppercase tracking-[0.2em] font-bold">
                  <tr>
                    <th className="px-6 py-4">Feature Name</th>
                    <th className="px-6 py-4">Model</th>
                    <th className="px-6 py-4">Scenario</th>
                    <th className="px-6 py-4">Importance Score</th>
                    <th className="px-6 py-4 text-center">Direction</th>
                    <th className="px-6 py-4" />
                  </tr>
                </thead>
                <tbody className="space-y-4">
                  {features.map((f) => {
                    const pct = maxDelta > 0 ? Math.round((Math.abs(f.delta_cv) / maxDelta) * 100) : 0;
                    const isPositive = f.delta_cv >= 0;
                    return (
                      <tr key={f.name} className="bg-surface-container-low hover:bg-surface-bright transition-all cursor-pointer group">
                        <td className="px-6 py-5 rounded-l-2xl">
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${f.rank === 1 ? 'bg-primary/10 text-primary' : 'bg-surface-container-highest text-on-surface-variant'}`}>
                              <span className="material-symbols-outlined text-lg" aria-hidden="true">
                                {f.rank === 1 ? 'stars' : 'analytics'}
                              </span>
                            </div>
                            <div>
                              <Link
                                href={`/runs/${runId}/features/${encodeURIComponent(f.name)}`}
                                className="font-bold text-on-surface font-headline hover:text-primary transition-colors"
                              >
                                {f.name}
                              </Link>
                              <p className="text-[10px] text-on-surface-variant/60">Rank #{f.rank}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          <span className="px-2 py-1 bg-surface-container-highest rounded text-[11px] font-mono text-primary">{f.model}</span>
                        </td>
                        <td className="px-6 py-5">
                          <span className="text-sm text-on-surface-variant">{f.scenario}</span>
                        </td>
                        <td className="px-6 py-5 w-64">
                          <div className="flex items-center gap-4">
                            <div className="flex-1 h-1.5 bg-surface-container-highest rounded-full overflow-hidden">
                              <div className="h-full bg-primary-container rounded-full" style={{ width: `${Math.max(pct, 3)}%` }} />
                            </div>
                            <span className="font-mono text-sm font-bold text-primary">{Math.abs(f.delta_cv).toFixed(4)}</span>
                          </div>
                        </td>
                        <td className="px-6 py-5 text-center">
                          <div className={`inline-flex items-center justify-center w-8 h-8 rounded-full ${isPositive ? 'bg-tertiary/10 text-tertiary' : 'bg-error/10 text-error'}`}>
                            <span className="material-symbols-outlined" aria-hidden="true">
                              {isPositive ? 'trending_up' : 'trending_down'}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-5 rounded-r-2xl text-right">
                          <Link href={`/runs/${runId}/features/${encodeURIComponent(f.name)}`}>
                            <span className="material-symbols-outlined text-on-surface-variant opacity-0 group-hover:opacity-100 transition-opacity" aria-hidden="true">chevron_right</span>
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Table Footer */}
          <div className="px-10 py-6 border-t border-outline-variant/10 flex justify-between items-center bg-surface-container-low/50">
            <p className="text-xs text-on-surface-variant font-medium">
              Showing <span className="text-on-surface font-bold">{features.length}</span> features
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-10 flex items-center gap-4 border-t border-outline-variant/10 pt-8">
          <Link href={`/runs/${runId}/features`} className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface transition-colors font-semibold text-sm">
            <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>All Features
          </Link>
          <span className="text-on-surface-variant/30">&middot;</span>
          <Link href={`/runs/${runId}/features/engineering`} className="text-on-surface-variant hover:text-on-surface transition-colors font-semibold text-sm">
            Feature Engineering
          </Link>
        </div>
      </div>
    </div>
  );
}

