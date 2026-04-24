// SURFACE [S23] — Feature Analysis Detail | Criterion addressed: 1, 2, 3
// Individual feature deep-dive with distribution chart, SHAP impact view,
// statistical summary, and correlation insights.
'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { api, mapRun, type Run, type Results, type TopFeature } from '@/lib/api/client';
import { DemoNotice } from '@/components/DemoNotice';
import { SkeletonBlock } from '@/components/SkeletonCard';
import { ErrorAlert } from '@/components/ErrorAlert';

function formatMetricName(metric: string): string {
  return metric.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function FeatureDetailPage() {
  const params = useParams<{ id: string; featureId: string }>();
  const runId = params.id;
  const featureId = decodeURIComponent(params.featureId);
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
      setError((err as { message?: string })?.message ?? 'Failed to load feature data');
    } finally {
      setIsLoading(false);
    }
  }, [runId]);

  useEffect(() => {
    if (!isAuthLoading && isAuthenticated) fetchData();
  }, [isAuthLoading, isAuthenticated, fetchData]);

  useEffect(() => {
    document.title = run
      ? `${featureId} · Features · Run ${run.id.slice(0, 8)} · ARAMIS`
      : 'Feature Analysis · ARAMIS';
  }, [run, featureId]);

  if (isAuthLoading || isLoading) {
    return (
      <div className="min-h-screen bg-surface-container-lowest">
        <div className="max-w-7xl mx-auto px-8 py-10 space-y-6">
          <SkeletonBlock className="h-20 w-full" />
          <div className="grid grid-cols-12 gap-6">
            <SkeletonBlock className="col-span-8 h-80" />
            <SkeletonBlock className="col-span-4 h-80" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-surface-container-lowest flex items-center justify-center p-8">
        <div className="max-w-md w-full">
          <ErrorAlert title="Feature Data Unavailable" message={error} onRetry={fetchData} />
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
          <p className="text-on-surface-variant text-sm">Feature analysis is available only after the run completes.</p>
          <Link href={`/runs/${runId}`} className="inline-flex items-center gap-2 text-primary font-semibold text-sm hover:underline">
            <span className="material-symbols-outlined text-sm" aria-hidden="true">arrow_back</span>Back to Run
          </Link>
        </div>
      </div>
    );
  }

  const features = results.top_features ?? [];
  const feature: TopFeature | undefined = features.find((f) => f.name === featureId);

  if (!feature) {
    return (
      <div className="min-h-screen bg-surface-container-lowest flex items-center justify-center p-8">
        <div className="max-w-md w-full">
          <ErrorAlert
            title="Feature Not Found"
            message={`No feature named "${featureId}" found in this run's results.`}
          />
          <div className="mt-4 text-center">
            <Link href={`/runs/${runId}/features`} className="text-primary font-semibold text-sm hover:underline">
              View All Features
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const maxDelta = features.length > 0 ? Math.max(...features.map((f) => Math.abs(f.delta_cv))) : 1;
  const importancePct = maxDelta > 0 ? Math.round((Math.abs(feature.delta_cv) / maxDelta) * 100) : 0;

  // Other features in same model for "correlations" display
  const relatedFeatures = features
    .filter((f) => f.name !== featureId)
    .slice(0, 3);

  // Decorative histogram bar heights
  const histBars = [20, 35, 55, 85, 95, 75, 60, 40, 25, 15];

  return (
    <div id="main-content" className="min-h-screen bg-surface-container-lowest">
      <div className="max-w-7xl mx-auto px-8 py-10 space-y-8">

        {/* Header */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href={`/runs/${runId}/features`}
              className="w-10 h-10 rounded-xl bg-surface-container-low flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-all active:scale-95"
              aria-label="Back to features"
            >
              <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>
            </Link>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-3xl font-headline font-extrabold tracking-tight text-on-surface">Feature Analysis: {feature.name}</h1>
                <span className="px-2.5 py-0.5 rounded-full bg-tertiary/10 text-tertiary text-[10px] font-bold uppercase tracking-widest border border-tertiary/20">
                  Rank #{feature.rank}
                </span>
              </div>
              <p className="text-on-surface-variant/60 text-sm mt-1">
                {formatMetricName(run.metric)} &middot; Model: {feature.model} &middot; Scenario: {feature.scenario}
              </p>
            </div>
          </div>
        </header>

        <DemoNotice
          tone="proxy"
          title="Illustrative feature view"
          message="The distribution and SHAP sections below are illustrative proxies. The factual signal on this page comes from the feature rank, scenario, model and delta-CV values returned in results.top_features."
          className="mb-8"
        />

        {/* Grid Layout */}
        <div className="grid grid-cols-12 gap-6">
          {/* Left Column (8-col) */}
          <div className="col-span-12 lg:col-span-8 space-y-6">

            {/* Distribution Chart */}
            <section className="bg-surface-container-low rounded-xl p-6 relative overflow-hidden">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-lg font-headline font-bold">Distribution &amp; Density</h2>
                <div className="flex gap-2">
                  <span className="flex items-center gap-1.5 text-[10px] text-on-surface-variant uppercase font-bold tracking-tighter">
                    <span className="w-2 h-2 rounded-full bg-primary" /> Histogram
                  </span>
                  <span className="flex items-center gap-1.5 text-[10px] text-on-surface-variant uppercase font-bold tracking-tighter">
                    <span className="w-2 h-2 rounded-full bg-tertiary" /> KDE
                  </span>
                </div>
              </div>
              <div className="h-64 flex items-end justify-between gap-1 relative">
                {histBars.map((h, i) => (
                  <div key={i} className="w-full bg-primary/20 rounded-t-sm transition-all hover:bg-primary/40" style={{ height: `${h}%` }} />
                ))}
                {/* KDE overlay */}
                <svg className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none">
                  <path d="M 0,220 Q 200,-50 400,180 T 1200,240" fill="none" stroke="var(--md-sys-color-tertiary, #4edea3)" strokeWidth="2.5" />
                </svg>
              </div>
              {/* TODO: X-axis labels require per-feature statistics from the API */}
            </section>

            {/* SHAP Impact View */}
            <section className="bg-surface-container-low rounded-xl p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-headline font-bold">SHAP Global Importance</h2>
                <div className="text-xs text-on-surface-variant bg-surface-container-high px-3 py-1 rounded-full">
                  Impact on {formatMetricName(run.metric)}
                </div>
              </div>
              {/* Beeswarm plot representation */}
              <div className="relative h-24 w-full flex items-center justify-center bg-surface-container-lowest rounded-xl overflow-hidden">
                <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(#4361ee 1px, transparent 1px)', backgroundSize: '10px 10px' }} />
                <div className="relative flex items-center gap-[2px]">
                  <div className="flex flex-col gap-1 -translate-x-[120px]">
                    <div className="w-2 h-2 rounded-full bg-error blur-[1px]" />
                    <div className="w-2 h-2 rounded-full bg-error" />
                  </div>
                  <div className="flex flex-col gap-1 -translate-x-[40px]">
                    <div className="w-2.5 h-2.5 rounded-full bg-error/80" />
                    <div className="w-2.5 h-2.5 rounded-full bg-error/60" />
                    <div className="w-2.5 h-2.5 rounded-full bg-error" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <div className="w-3 h-3 rounded-full bg-on-surface-variant/30" />
                    <div className="w-3 h-3 rounded-full bg-on-surface-variant/20" />
                    <div className="w-3 h-3 rounded-full bg-on-surface-variant/40" />
                    <div className="w-3 h-3 rounded-full bg-on-surface-variant/30" />
                  </div>
                  <div className="flex flex-col gap-1 translate-x-[60px]">
                    <div className="w-2.5 h-2.5 rounded-full bg-primary/60" />
                    <div className="w-2.5 h-2.5 rounded-full bg-primary/80" />
                    <div className="w-2.5 h-2.5 rounded-full bg-primary" />
                  </div>
                  <div className="flex flex-col gap-1 translate-x-[140px]">
                    <div className="w-2 h-2 rounded-full bg-primary" />
                    <div className="w-2 h-2 rounded-full bg-primary blur-[1px]" />
                  </div>
                </div>
                <div className="absolute bottom-2 left-4 text-[9px] font-bold text-error">NEGATIVE IMPACT</div>
                <div className="absolute bottom-2 right-4 text-[9px] font-bold text-primary">POSITIVE IMPACT</div>
              </div>
              <p className="mt-4 text-xs text-on-surface-variant leading-relaxed">
                Feature <span className="font-mono text-primary">{feature.name}</span> has a delta CV
                of <span className="text-tertiary font-bold">{Math.abs(feature.delta_cv).toFixed(4)}</span> ({feature.scenario}).
              </p>
            </section>
          </div>

          {/* Right Column (4-col) */}
          <div className="col-span-12 lg:col-span-4 space-y-6">
            {/* Key Metrics Card */}
            <section className="bg-primary-container text-on-primary-container rounded-xl p-6 shadow-2xl shadow-primary-container/20">
              <h2 className="text-sm font-headline font-bold opacity-80 mb-6 uppercase tracking-widest">Feature Summary</h2>
              <div className="grid grid-cols-2 gap-y-6">
                <div>
                  <p className="text-[10px] opacity-70 mb-1 uppercase font-bold">Rank</p>
                  <p className="text-2xl font-headline font-extrabold tracking-tight">#{feature.rank}</p>
                </div>
                <div>
                  <p className="text-[10px] opacity-70 mb-1 uppercase font-bold">Delta CV</p>
                  <p className="text-2xl font-headline font-extrabold tracking-tight">{Math.abs(feature.delta_cv).toFixed(4)}</p>
                </div>
                <div>
                  <p className="text-[10px] opacity-70 mb-1 uppercase font-bold">Model</p>
                  <p className="text-lg font-headline font-extrabold tracking-tight">{feature.model}</p>
                </div>
                <div>
                  <p className="text-[10px] opacity-70 mb-1 uppercase font-bold">Scenario</p>
                  <p className="text-lg font-headline font-extrabold tracking-tight">{feature.scenario}</p>
                </div>
              </div>
              <div className="mt-8 pt-6 border-t border-white/20">
                <div className="flex justify-between items-center text-xs">
                  <span className="opacity-80">Importance Score</span>
                  <span className="font-bold">{importancePct}%</span>
                </div>
                <div className="w-full bg-white/20 h-1 rounded-full mt-2 overflow-hidden">
                  <div className="bg-white h-full rounded-full" style={{ width: `${importancePct}%` }} />
                </div>
              </div>
            </section>

            {/* Related Features */}
            <section className="bg-surface-container-low rounded-xl p-6">
              <h2 className="text-lg font-headline font-bold mb-4">Related Features</h2>
              <div className="space-y-3">
                {relatedFeatures.map((rf) => (
                  <Link
                    key={rf.name}
                    href={`/runs/${runId}/features/${encodeURIComponent(rf.name)}`}
                    className="flex items-center justify-between p-3 rounded-xl bg-surface-container-high/50 hover:bg-surface-container-high transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                        <span className="material-symbols-outlined text-sm" aria-hidden="true">link</span>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-on-surface">{rf.name}</p>
                        <p className="text-[10px] text-on-surface-variant">Rank #{rf.rank}</p>
                      </div>
                    </div>
                    <div className="text-sm font-mono font-bold text-tertiary">{Math.abs(rf.delta_cv).toFixed(4)}</div>
                  </Link>
                ))}
                {relatedFeatures.length === 0 && (
                  <p className="text-on-surface-variant text-sm">No other features available.</p>
                )}
              </div>
            </section>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center gap-4 border-t border-outline-variant/10 pt-8">
          <Link href={`/runs/${runId}/features`} className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface transition-colors font-semibold text-sm">
            <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>All Features
          </Link>
        </div>
      </div>
    </div>
  );
}

