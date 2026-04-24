// SURFACE [S20] — Model Inspector Page | Criterion addressed: 1, 2, 3
// Full-page model detail view for a specific model within a completed run.
// Ported from slide-over panel in model_inspector_xgboost_v4_pro HTML references.
'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { api, mapRun, type Run, type Results } from '@/lib/api/client';
import { getChampionFromResults } from '@/lib/champion';
import { normaliseModelKey, LOWER_IS_BETTER } from '@/lib/modelName';
import { StatusBadge } from '@/components/StatusBadge';
import { SkeletonBlock } from '@/components/SkeletonCard';
import { ErrorAlert } from '@/components/ErrorAlert';
import { DemoNotice } from '@/components/DemoNotice';

export default function ModelInspectorPage() {
  const params = useParams<{ id: string; modelId: string }>();
  const runId = params.id;
  const modelId = decodeURIComponent(params.modelId);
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
      ? `${normaliseModelKey(modelId)} · Run ${run.id.slice(0, 8)} · ARAMIS`
      : 'Model Inspector · ARAMIS';
  }, [run, modelId]);

  // ── Loading ───────────────────────────────────────────────────────────────
  if (isAuthLoading || isLoading) {
    return (
      <div className="min-h-screen bg-surface-container-lowest">
        <div className="max-w-4xl mx-auto px-8 py-10 space-y-6">
          <SkeletonBlock className="h-32 w-full" />
          <div className="grid grid-cols-2 gap-4">
            <SkeletonBlock className="h-32" /><SkeletonBlock className="h-32" />
            <SkeletonBlock className="h-32" /><SkeletonBlock className="h-32" />
          </div>
          <SkeletonBlock className="h-48 w-full" />
          <SkeletonBlock className="h-48 w-full" />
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
          <p className="text-on-surface-variant">Model details are only available once the run has completed.</p>
          <StatusBadge status={run.status} />
          <Link href={`/runs/${runId}`} className="inline-flex items-center gap-2 text-primary hover:underline text-sm font-semibold mt-4">
            <span className="material-symbols-outlined text-sm">arrow_back</span>Back to Run
          </Link>
        </div>
      </div>
    );
  }

  // ── Model lookup ──────────────────────────────────────────────────────────
  const modelScores = results.model_scores ?? {};
  const modelStds = results.model_stds ?? {};
  const score = modelScores[modelId];

  if (score === undefined) {
    return (
      <div className="min-h-screen bg-surface-container-lowest flex items-center justify-center p-8">
        <div className="max-w-md w-full space-y-4">
          <ErrorAlert
            title="Model Not Found"
            message={`No model with key "${modelId}" was found in the results for this run.`}
          />
          <Link href={`/runs/${runId}/models`} className="inline-flex items-center gap-2 text-primary hover:underline text-sm font-semibold">
            <span className="material-symbols-outlined text-sm">arrow_back</span>
            Back to Model Comparison
          </Link>
        </div>
      </div>
    );
  }

  // ── Derived values ────────────────────────────────────────────────────────
  const modelName = normaliseModelKey(modelId);
  const std = modelStds[modelId] ?? null;
  const champion = getChampionFromResults(results, run.metric);
  const isChampion = champion != null && score === champion.score;
  const lowerIsBetter = LOWER_IS_BETTER.includes(run.metric.toLowerCase());
  const baselineScore = results.baseline_score;
  const publicScore = results.holdout_score;

  // Delta vs baseline
  const baselineDelta = baselineScore != null
    ? ((score - baselineScore) * (lowerIsBetter ? -1 : 1) * 100).toFixed(1)
    : null;

  // Rank among all models
  const sortedModels = Object.entries(modelScores)
    .sort(([, a], [, b]) => lowerIsBetter ? a - b : b - a);
  const rank = sortedModels.findIndex(([k]) => k === modelId) + 1;

  // Features specific to this model (or all if model field doesn't match)
  const topFeatures = results.top_features ?? [];
  const modelFeatures = topFeatures.filter((f) => {
    const fModel = f.model?.toLowerCase().replace(/[_\s-]/g, '');
    const mId = modelId.toLowerCase().replace(/[_\s-]/g, '');
    return fModel === mId || fModel?.includes(mId) || mId.includes(fModel ?? '');
  });
  const featuresToShow = modelFeatures.length > 0 ? modelFeatures : topFeatures;
  const maxFeatureImpact = featuresToShow.length > 0
    ? Math.max(...featuresToShow.map((f) => Math.abs(f.delta_cv)))
    : 1;

  // Related artifacts for this model
  const modelArtifacts = results.artifacts.filter((a) => {
    const key = a.storage_key.toLowerCase();
    const mid = modelId.toLowerCase();
    return key.includes(mid) || key.includes(mid.replace(/_/g, ''));
  });

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div id="main-content" className="min-h-screen bg-surface-container-lowest">
      <div className="max-w-4xl mx-auto px-8 py-10">

        {/* ── Header ─────────────────────────────────────────────────────── */}
        <header className="mb-10 p-8 bg-surface-container-low/50 rounded-2xl">
          <div className="flex items-center gap-3 mb-4">
            <Link
              href={`/runs/${runId}/models`}
              className="w-10 h-10 rounded-xl bg-surface-container-low flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-all active:scale-95"
              aria-label="Back to model comparison"
            >
              <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>
            </Link>
            <span className="text-[10px] font-bold tracking-[0.2em] text-primary bg-primary/10 px-2 py-0.5 rounded-full uppercase">
              Rank #{rank}
            </span>
          </div>
          <h1 className="font-headline font-extrabold text-3xl tracking-tight text-on-surface">{modelName}</h1>
          <div className="flex items-center gap-3 mt-3">
            {isChampion && (
              <span className="flex items-center gap-1.5 px-3 py-1 bg-tertiary/10 text-tertiary rounded-full text-xs font-bold uppercase tracking-wider">
                <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">stars</span>
                Champion
              </span>
            )}
            {!isChampion && (
              <span className="flex items-center gap-1.5 px-3 py-1 bg-on-surface-variant/10 text-on-surface-variant/60 rounded-full text-xs font-bold uppercase tracking-wider">
                Challenger
              </span>
            )}
            <span className="text-on-surface-variant/40 text-xs">&middot; Key: {modelId}</span>
          </div>
        </header>

        <DemoNotice
          tone="decorative"
          title="Illustrative model diagnostics"
          message="Primary scores and artifact links come from backend results. Evaluation curves and hyperparameter blocks on this page are illustrative, not serialized model diagnostics."
          className="mb-8"
        />

        {/* ── Performance Metrics ─────────────────────────────────────────── */}
        <section className="mb-10">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-headline font-bold text-sm tracking-widest text-on-surface-variant/80 uppercase">Performance Metrics</h3>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {/* Primary score */}
            <MetricCard
              label={run.metric.replace(/_/g, ' ')}
              value={score.toFixed(4)}
              delta={baselineDelta != null ? `${Number(baselineDelta) >= 0 ? '+' : ''}${baselineDelta}%` : undefined}
              sparkColor="#4361ee"
            />
            {/* Std Dev */}
            <MetricCard
              label="Std Deviation"
              value={std != null ? `±${std.toFixed(5)}` : '--'}
              tag={std != null && std < 0.01 ? 'STABLE' : undefined}
              sparkColor="#4edea3"
            />
            {/* Public score */}
            <MetricCard
              label="Public Score"
              value={isChampion && publicScore != null ? publicScore.toFixed(4) : '--'}
            />
            {/* Rank */}
            <MetricCard
              label="Overall Rank"
              value={`#${rank} / ${sortedModels.length}`}
            />
          </div>
        </section>

        {/* ── ROC Curve (decorative SVG) ──────────────────────────────────── */}
        <section className="mb-10">
          <h3 className="font-headline font-bold text-sm tracking-widest text-on-surface-variant/80 uppercase mb-6">Evaluation Curves</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* ROC */}
            <div className="bg-surface-container-low rounded-xl p-6">
              <div className="flex justify-between items-center mb-4">
                <h4 className="font-headline font-bold text-on-surface">ROC Curve</h4>
                <span className="text-xs font-mono text-on-surface-variant/60">AUC: {score.toFixed(4)}</span>
              </div>
              <div className="h-48 w-full relative bg-surface-container-lowest rounded-lg border border-outline-variant/10 overflow-hidden">
                <div className="absolute inset-0 p-4">
                  <div className="w-full h-full border-l border-b border-outline-variant/30 relative">
                    <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                      <line x1="0" y1="100" x2="100" y2="0" stroke="#444655" strokeDasharray="4" strokeWidth="0.5" />
                      <path d="M 0 100 Q 8 8, 100 0" fill="none" stroke="#4361EE" strokeWidth="3" />
                      <path d="M 0 100 Q 8 8, 100 0" fill="none" stroke="#4361EE" strokeOpacity="0.1" strokeWidth="8" />
                    </svg>
                  </div>
                </div>
              </div>
              <div className="flex justify-between mt-2 text-[9px] font-mono text-on-surface-variant/40">
                <span>FPR 0.0</span><span>1.0</span>
              </div>
            </div>

            {/* Precision-Recall */}
            <div className="bg-surface-container-low rounded-xl p-6">
              <div className="flex justify-between items-center mb-4">
                <h4 className="font-headline font-bold text-on-surface">Precision-Recall</h4>
              </div>
              <div className="h-48 w-full relative bg-surface-container-lowest rounded-lg border border-outline-variant/10 overflow-hidden p-4">
                <svg className="w-full h-full" viewBox="0 0 300 150" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id={`pr-grad-${modelId}`} x1="0%" x2="0%" y1="0%" y2="100%">
                      <stop offset="0%" style={{ stopColor: '#4361EE', stopOpacity: 1 }} />
                      <stop offset="100%" style={{ stopColor: '#4361EE', stopOpacity: 0 }} />
                    </linearGradient>
                  </defs>
                  <path d="M 0 10 L 150 20 L 250 80 L 300 140" fill="none" stroke="#4361EE" strokeWidth="2" />
                  <path d="M 0 10 L 150 20 L 250 80 L 300 140 L 300 150 L 0 150 Z" fill={`url(#pr-grad-${modelId})`} fillOpacity="0.15" />
                  <circle cx="200" cy="50" fill="#bac3ff" r="3" />
                </svg>
              </div>
              <div className="flex justify-between mt-2 text-[9px] font-mono text-on-surface-variant/40 uppercase tracking-widest">
                <span>Recall</span><span>Precision</span>
              </div>
            </div>
          </div>
        </section>

        {/* ── Feature Importance ──────────────────────────────────────────── */}
        {featuresToShow.length > 0 && (
          <section className="mb-10">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-headline font-bold text-sm tracking-widest text-on-surface-variant/80 uppercase">Feature Importance</h3>
              <span className="material-symbols-outlined text-on-surface-variant/40 text-sm" aria-hidden="true">settings_input_component</span>
            </div>
            <div className="bg-surface-container-low rounded-xl p-6 space-y-5">
              {featuresToShow.slice(0, 8).map((feat, i) => {
                const barWidth = Math.round((Math.abs(feat.delta_cv) / maxFeatureImpact) * 100);
                const opacity = Math.max(0.3, 1 - i * 0.1);
                return (
                  <div key={feat.name} className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-on-surface-variant font-mono truncate mr-2">{feat.name}</span>
                      <span className="text-primary font-bold flex-shrink-0">
                        {feat.delta_cv >= 0 ? '+' : ''}{feat.delta_cv.toFixed(4)}
                      </span>
                    </div>
                    <div className="w-full bg-surface-container-highest h-2 rounded-full">
                      <div className="h-full bg-primary rounded-full" style={{ width: `${barWidth}%`, opacity }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* ── Hyperparameters (decorative — not in API) ────────────────────── */}
        <section className="mb-10">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-headline font-bold text-sm tracking-widest text-on-surface-variant/80 uppercase">Hyperparameters</h3>
          </div>
          <div className="bg-surface-container-low rounded-xl overflow-hidden">
            <div className="p-6 text-center text-on-surface-variant/50 text-sm">
              <span className="material-symbols-outlined text-lg mb-2 block" aria-hidden="true">tune</span>
              Hyperparameter details are not available from the current API.
              <br />
              <span className="text-xs text-on-surface-variant/30">Full hyperparameter logging will be available in a future release.</span>
            </div>
          </div>
        </section>

        {/* ── Artifacts ──────────────────────────────────────────────────── */}
        {modelArtifacts.length > 0 && (
          <section className="mb-10">
            <h3 className="font-headline font-bold text-sm tracking-widest text-on-surface-variant/80 uppercase mb-6">Model Artifacts</h3>
            <div className="bg-surface-container-low rounded-xl divide-y divide-outline-variant/10">
              {modelArtifacts.map((artifact) => (
                <div key={artifact.id} className="flex items-center justify-between p-4">
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-primary" aria-hidden="true">description</span>
                    <div>
                      <p className="text-sm font-semibold text-on-surface">{artifact.storage_key.split('/').pop()}</p>
                      <p className="text-[10px] text-on-surface-variant/50 font-mono">
                        {artifact.type} &middot; {(artifact.size_bytes / 1024).toFixed(1)} KB
                        {artifact.source_phase && ` · ${artifact.source_phase}`}
                      </p>
                    </div>
                  </div>
                  {artifact.download_url && (
                    <a
                      href={artifact.download_url}
                      className="text-primary hover:underline text-xs font-semibold flex items-center gap-1"
                      download
                    >
                      <span className="material-symbols-outlined text-sm" aria-hidden="true">download</span>
                      Download
                    </a>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ── Context: Other Models ──────────────────────────────────────── */}
        <section className="mb-10">
          <h3 className="font-headline font-bold text-sm tracking-widest text-on-surface-variant/80 uppercase mb-6">Other Models in Run</h3>
          <div className="flex flex-wrap gap-3">
            {sortedModels
              .filter(([k]) => k !== modelId)
              .slice(0, 8)
              .map(([key, s]) => (
                <Link
                  key={key}
                  href={`/runs/${runId}/models/${encodeURIComponent(key)}`}
                  className="flex items-center gap-2 bg-surface-container-low px-4 py-2.5 rounded-xl ring-1 ring-outline-variant/15 hover:bg-surface-container transition-colors text-sm"
                >
                  <span className="font-semibold text-on-surface">{normaliseModelKey(key)}</span>
                  <span className="font-mono text-on-surface-variant/60 text-xs">{s.toFixed(4)}</span>
                </Link>
              ))}
          </div>
        </section>

        {/* ── Footer ─────────────────────────────────────────────────────── */}
        <footer className="border-t border-outline-variant/10 pt-8 flex items-center gap-4">
          <Link href={`/runs/${runId}/models`} className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface transition-colors font-semibold text-sm">
            <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>
            Back to Model Comparison
          </Link>
          <span className="text-outline-variant/30">&middot;</span>
          <Link href={`/runs/${runId}`} className="text-on-surface-variant/60 hover:text-on-surface transition-colors text-sm">
            Back to Run
          </Link>
        </footer>
      </div>
    </div>
  );
}

// ── Metric Card ──────────────────────────────────────────────────────────────

function MetricCard({
  label,
  value,
  delta,
  tag,
  sparkColor,
}: {
  label: string;
  value: string;
  delta?: string;
  tag?: string;
  sparkColor?: string;
}) {
  return (
    <div className="bg-surface-container-low p-5 rounded-xl border border-transparent hover:border-primary/20 transition-all">
      <div className="flex justify-between items-start mb-2">
        <span className="text-xs font-medium text-on-surface-variant/60 capitalize">{label}</span>
        {delta && <span className="text-[10px] font-bold text-tertiary">{delta}</span>}
        {tag && <span className="text-[10px] font-bold text-tertiary-fixed-dim">{tag}</span>}
      </div>
      <div className="text-2xl font-mono font-bold text-on-surface">{value}</div>
      {sparkColor && (
        <div className="mt-4 h-8 w-full bg-surface-container-high relative rounded overflow-hidden">
          <div className="absolute bottom-0 left-0 h-full w-full opacity-20 bg-gradient-to-t from-primary to-transparent" />
          <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
            <path
              d="M0 25 L40 22 L80 28 L120 15 L160 18 L200 5 L240 10"
              fill="none"
              stroke={sparkColor}
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </div>
      )}
    </div>
  );
}

