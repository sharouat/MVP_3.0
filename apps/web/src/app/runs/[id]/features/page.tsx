// SURFACE [S22] — Global Feature Importance Detail | Criterion addressed: 1, 2, 3
// Comprehensive feature importance table with KPI cards, ranked by delta_cv
// from the Results API top_features array.
'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { api, mapRun, type Run, type Results, type TopFeature } from '@/lib/api/client';
import { SkeletonBlock } from '@/components/SkeletonCard';
import { ErrorAlert } from '@/components/ErrorAlert';

function formatMetricName(metric: string): string {
  return metric.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function FeaturesPage() {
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
      setError((err as { message?: string })?.message ?? 'Failed to load features');
    } finally {
      setIsLoading(false);
    }
  }, [runId]);

  useEffect(() => {
    if (!isAuthLoading && isAuthenticated) fetchData();
  }, [isAuthLoading, isAuthenticated, fetchData]);

  useEffect(() => {
    document.title = run
      ? `Features · Run ${run.id.slice(0, 8)} · ARAMIS`
      : 'Feature Importance · ARAMIS';
  }, [run]);

  if (isAuthLoading || isLoading) {
    return (
      <div className="min-h-screen bg-surface-container-lowest">
        <div className="max-w-7xl mx-auto px-8 py-10 space-y-6">
          <SkeletonBlock className="h-20 w-full" />
          <div className="grid grid-cols-4 gap-6">
            {[0, 1, 2, 3].map((i) => <SkeletonBlock key={i} className="h-32" />)}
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
          <ErrorAlert title="Features Unavailable" message={error} onRetry={fetchData} />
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
          <p className="text-on-surface-variant text-sm">Feature importance data is available only after the run completes.</p>
          <Link href={`/runs/${runId}`} className="inline-flex items-center gap-2 text-primary font-semibold text-sm hover:underline">
            <span className="material-symbols-outlined text-sm" aria-hidden="true">arrow_back</span>Back to Run
          </Link>
        </div>
      </div>
    );
  }

  const features = results.top_features ?? [];
  const maxDelta = features.length > 0 ? Math.max(...features.map((f) => Math.abs(f.delta_cv))) : 1;
  const avgDelta = features.length > 0 ? features.reduce((s, f) => s + Math.abs(f.delta_cv), 0) / features.length : 0;
  const topFeature = features[0] ?? null;

  return (
    <div id="main-content" className="min-h-screen bg-surface-container-lowest">
      <div className="max-w-7xl mx-auto px-8 py-10">

        {/* Header */}
        <header className="mb-12">
          <div className="flex items-center gap-4 mb-4">
            <Link
              href={`/runs/${runId}`}
              className="w-10 h-10 rounded-xl bg-surface-container-low flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-all active:scale-95"
              aria-label="Back to run"
            >
              <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>
            </Link>
            <div>
              <h1 className="text-4xl font-headline font-extrabold tracking-tight text-on-surface">Global Feature Importance</h1>
              <p className="text-on-surface-variant max-w-2xl font-light">
                Feature contributions ranked by permutation importance ({formatMetricName(run.metric)}).
              </p>
            </div>
          </div>
        </header>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6 mb-12">
          <div className="bg-surface-container-low p-6 rounded-xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-primary-container/10 blur-3xl rounded-full -mr-12 -mt-12 group-hover:bg-primary-container/20 transition-colors" />
            <p className="text-xs font-mono text-tertiary uppercase tracking-widest mb-4">Top Impacting Feature</p>
            <h3 className="text-2xl font-headline font-bold text-on-surface mb-1">{topFeature?.name ?? 'N/A'}</h3>
            <p className="text-sm text-on-surface-variant">{topFeature ? `${Math.abs(topFeature.delta_cv).toFixed(4)} delta CV` : '--'}</p>
          </div>

          <div className="bg-surface-container-low p-6 rounded-xl relative overflow-hidden">
            <p className="text-xs font-mono text-on-surface-variant/60 uppercase tracking-widest mb-4">Total Evaluated</p>
            <div className="flex items-baseline gap-2">
              <h3 className="text-4xl font-headline font-extrabold text-on-surface">{features.length}</h3>
              <span className="text-on-surface-variant font-mono">Features</span>
            </div>
          </div>

          <div className="bg-surface-container-low p-6 rounded-xl relative overflow-hidden">
            <p className="text-xs font-mono text-primary uppercase tracking-widest mb-4">Average Impact Score</p>
            <h3 className="text-4xl font-headline font-extrabold text-on-surface">{avgDelta.toFixed(4)}</h3>
            <div className="w-full bg-surface-container-high h-1.5 rounded-full mt-4 overflow-hidden">
              <div className="bg-primary-container h-full rounded-full" style={{ width: `${maxDelta > 0 ? Math.round((avgDelta / maxDelta) * 100) : 0}%` }} />
            </div>
          </div>

          <div className="md:col-span-3 lg:col-span-1 bg-surface-container-high/50 p-6 rounded-xl border border-outline-variant/10 flex flex-col justify-center">
            <p className="text-sm italic text-on-surface-variant/80">
              &ldquo;Feature importance represents the relative contribution of each variable to the model&rsquo;s predictive power.&rdquo;
            </p>
          </div>
        </div>

        {/* Feature Table */}
        <section className="bg-surface-container-low rounded-xl overflow-hidden">
          <div className="px-8 py-6 flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-4 w-full md:w-auto">
              <h2 className="text-xl font-headline font-bold">Feature Distribution</h2>
              <span className="px-3 py-1 bg-surface-container-highest text-on-surface-variant text-[10px] uppercase font-mono tracking-tighter rounded-full">
                Showing {features.length}
              </span>
            </div>
          </div>

          {features.length === 0 ? (
            <div className="px-8 pb-8 text-on-surface-variant text-sm">No feature data available for this run.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="text-on-surface-variant text-[10px] uppercase tracking-[0.1em] font-mono border-b border-outline-variant/10">
                    <th className="px-8 py-4 font-normal">Rank</th>
                    <th className="px-8 py-4 font-normal">Feature Name</th>
                    <th className="px-8 py-4 font-normal w-1/4">Importance Score</th>
                    <th className="px-8 py-4 font-normal">Delta CV</th>
                    <th className="px-8 py-4 font-normal">Model</th>
                    <th className="px-8 py-4 font-normal text-right">Scenario</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/5">
                  {features.map((f, idx) => {
                    const pct = maxDelta > 0 ? Math.round((Math.abs(f.delta_cv) / maxDelta) * 100) : 0;
                    const isTop = idx === 0;
                    return (
                      <tr key={f.name} className="hover:bg-surface-bright/30 transition-colors group cursor-default">
                        <td className="px-8 py-5 font-mono text-on-surface-variant/50">
                          #{String(f.rank).padStart(2, '0')}
                        </td>
                        <td className="px-8 py-5">
                          <div className="flex items-center gap-3">
                            {isTop && (
                              <span className="material-symbols-outlined text-primary text-sm" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">stars</span>
                            )}
                            <Link
                              href={`/runs/${runId}/features/${encodeURIComponent(f.name)}`}
                              className="font-bold text-on-surface hover:text-primary transition-colors"
                            >
                              {f.name}
                            </Link>
                          </div>
                        </td>
                        <td className="px-8 py-5">
                          <div className="flex items-center gap-4">
                            <div className="flex-1 h-2 bg-surface-container-highest rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${isTop ? 'bg-gradient-to-r from-primary-container to-primary shadow-[0_0_12px_rgba(67,97,238,0.3)]' : 'bg-primary-container/60'}`}
                                style={{ width: `${Math.max(pct, 3)}%` }}
                              />
                            </div>
                            <span className="text-xs font-mono text-on-surface-variant">{(pct / 100).toFixed(3)}</span>
                          </div>
                        </td>
                        <td className="px-8 py-5 font-mono text-sm">{Math.abs(f.delta_cv).toFixed(4)}</td>
                        <td className="px-8 py-5 font-mono text-sm text-on-surface-variant">{f.model}</td>
                        <td className="px-8 py-5 text-right">
                          <span className="bg-surface-container-highest text-on-surface-variant px-2 py-1 rounded-md font-mono text-xs">{f.scenario}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Footer */}
        <div className="mt-10 flex items-center gap-4 border-t border-outline-variant/10 pt-8">
          <Link href={`/runs/${runId}`} className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface transition-colors font-semibold text-sm">
            <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>Back to Run
          </Link>
          <span className="text-on-surface-variant/30">&middot;</span>
          <Link href={`/runs/${runId}/features/engineering`} className="text-on-surface-variant hover:text-on-surface transition-colors font-semibold text-sm">
            Feature Engineering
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

