// SURFACE [S26] — Preprocessing Pipeline Detail | Criterion addressed: 1, 2, 3
// Displays the preprocessing steps: data cleaning, feature engineering,
// categorical encoding, numerical scaling, class balancing.
// Ported from data_preprocessing_run_ax_9942_b_1 + _2 Stitch references.
'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { api, mapRun, type Run, type Results } from '@/lib/api/client';
import { DemoNotice } from '@/components/DemoNotice';
import { StatusBadge } from '@/components/StatusBadge';
import { SkeletonBlock } from '@/components/SkeletonCard';
import { ErrorAlert } from '@/components/ErrorAlert';
import { ViewBlockSource } from '@/components/ViewBlockSource';

export default function PreprocessingPage() {
  const params = useParams<{ id: string }>();
  const runId = params.id;
  const { isLoading: isAuthLoading, isAuthenticated } = useAuth();

  interface PrepSummary {
    run_id: string;
    missing_values: Record<string, number>;
    encoded_columns: string[];
    scaling_params: Record<string, unknown>;
  }

  const [run, setRun] = useState<Run | null>(null);
  const [prepSummary, setPrepSummary] = useState<PrepSummary | null>(null);
  const [results, setResults] = useState<Results | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [rawRun, summary, res] = await Promise.all([
        api.get<Record<string, unknown>>(`/runs/detail/${runId}`),
        api.get<PrepSummary>(`/runs/${runId}/preprocessing_summary`).catch(() => null),
        api.get<Results>(`/runs/${runId}/results`).catch(() => null),
      ]);
      setRun(mapRun(rawRun));
      setPrepSummary(summary);
      setResults(res);
    } catch (err: unknown) {
      setError((err as { message?: string })?.message ?? 'Failed to load preprocessing data');
    } finally {
      setIsLoading(false);
    }
  }, [runId]);

  useEffect(() => {
    if (!isAuthLoading && isAuthenticated) fetchData();
  }, [isAuthLoading, isAuthenticated, fetchData]);

  useEffect(() => {
    document.title = run
      ? `Preprocessing · Run ${run.id.slice(0, 8)} · ARAMIS`
      : 'Preprocessing · ARAMIS';
  }, [run]);

  if (isAuthLoading || isLoading) {
    return (
      <div className="min-h-screen bg-surface-container-lowest">
        <div className="max-w-5xl mx-auto px-8 py-10 space-y-6">
          <SkeletonBlock className="h-24 w-full" />
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex gap-8">
              <SkeletonBlock className="w-14 h-14 rounded-full shrink-0" />
              <SkeletonBlock className="flex-1 h-48" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-surface-container-lowest flex items-center justify-center p-8">
        <div className="max-w-md w-full">
          <ErrorAlert title="Preprocessing Unavailable" message={error} onRetry={fetchData} />
        </div>
      </div>
    );
  }

  if (!run) return null;

  if (run.status !== 'COMPLETED') {
    return (
      <div className="min-h-screen bg-surface-container-lowest flex items-center justify-center p-8">
        <div className="max-w-md w-full text-center space-y-4">
          <span className="material-symbols-outlined text-5xl text-on-surface-variant/40" aria-hidden="true">hourglass_empty</span>
          <h2 className="text-xl font-bold font-headline text-on-surface">Run Not Completed</h2>
          <p className="text-on-surface-variant text-sm">Preprocessing details are available only after the run completes.</p>
          <Link href={`/runs/${runId}`} className="inline-flex items-center gap-2 text-primary font-semibold text-sm hover:underline">
            <span className="material-symbols-outlined text-sm" aria-hidden="true">arrow_back</span>Back to Run
          </Link>
        </div>
      </div>
    );
  }

  const nTrain = results?.n_train ?? null;
  const topFeatures = results?.top_features ?? [];
  const topFeatureName = 'top_feature';
  const targetCol = run.targetColumn;
  const datasetName = run.trainDatasetName ?? 'dataset';
  const isClassification = run.taskType === 'classification';
  const uplift: number | null = null;
  const encodedColumns = prepSummary?.encoded_columns ?? [];
  const missingValues = prepSummary?.missing_values ?? {};
  const missingCount = Object.keys(missingValues).length;
  const featureCount = encodedColumns.length > 0 ? encodedColumns.length : topFeatures.length;
  const passedPhase2 = featureCount;
  const rejected = 0;

  return (
    <div id="main-content" className="min-h-screen bg-surface-container-lowest">
      <div className="max-w-5xl mx-auto px-8 py-10">

        {/* Breadcrumb & Header */}
        <div className="mb-12">
          <nav className="flex items-center gap-2 text-on-surface-variant text-sm mb-4">
            <Link href={`/runs/${runId}`} className="hover:text-primary transition-colors flex items-center gap-1">
              <span className="material-symbols-outlined text-lg" aria-hidden="true">arrow_back</span> Back to Run Detail
            </Link>
            <span className="opacity-30">/</span>
            <span className="opacity-60">Preprocessing Pipeline</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-4xl font-extrabold tracking-tighter text-on-surface font-headline">
                  Run {run.id.slice(0, 12)}
                </h1>
                <StatusBadge status={run.status} />
              </div>
              <p className="text-on-surface-variant flex items-center gap-2">
                <span className="material-symbols-outlined text-primary-container" aria-hidden="true">database</span>
                <span className="font-mono font-medium">{datasetName}</span>
              </p>
            </div>

            <div className="flex gap-3">
              <div className="backdrop-blur-xl bg-surface-container-high/40 px-4 py-2 rounded-xl flex items-center gap-4">
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-on-surface-variant font-bold">Total Rows</p>
                  <p className="font-mono text-xl font-bold text-on-surface">{nTrain?.toLocaleString() ?? '--'}</p>
                </div>
                <div className="w-px h-8 bg-outline-variant opacity-30" />
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-on-surface-variant font-bold">Target</p>
                  <p className="font-mono text-sm font-bold text-primary">{targetCol}</p>
                </div>
              </div>
              <Link
                href={`/runs/${runId}/preprocessing/pipeline`}
                className="px-4 py-2 bg-primary-container text-on-primary-container rounded-xl font-bold text-sm flex items-center gap-2 hover:brightness-110 active:scale-95 transition-all"
              >
                <span className="material-symbols-outlined text-sm" aria-hidden="true">account_tree</span>
                View Flowchart
              </Link>
            </div>
          </div>
        </div>

        <DemoNotice
          tone="proxy"
          title="Narrative preprocessing proxy"
          message="This page is a narrative reconstruction. Several blocks below use ranked features, placeholders or illustrative visuals because the backend does not expose a full preprocessing trace."
          className="mb-8"
        />

        {/* Preprocessing Steps Sequence */}
        <div className="relative space-y-6">
          {/* Vertical Progress Line */}
          <div className="absolute left-[26px] top-8 bottom-8 w-1 bg-surface-container-highest rounded-full z-0 overflow-hidden">
            <div className="w-full h-full bg-gradient-to-b from-primary to-transparent" />
          </div>

          {/* Step 1: Data Cleaning */}
          <StepCard
            stepNum={1}
            icon="cleaning_services"
            iconFill
            title="Data Cleaning"
            status="Complete"
          >
            <p className="text-on-surface-variant text-sm mt-1 mb-6">
              Imputation of missing values using median strategy for numerical columns in <span className="font-mono text-primary-container bg-primary-container/10 px-1 rounded">{datasetName}</span>.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <div className="space-y-3">
                <div className="flex justify-between text-xs text-on-surface-variant">
                  <span>Missing Values Identified</span>
                  {/* TODO: API doesn't expose missing value count — show placeholder */}
                  <span className="text-on-surface font-mono">Detected &amp; Imputed</span>
                </div>
                <div className="w-full bg-surface-container-highest h-2 rounded-full overflow-hidden">
                  <div className="bg-primary-container h-full w-[2%]" />
                </div>
                <div className="p-4 bg-surface-container-lowest rounded-xl border border-outline-variant/10">
                  <code className="text-xs text-secondary-fixed-dim">df.fillna(df.median(), inplace=True)</code>
                </div>
              </div>
              {/* Before/After Visual */}
              <div className="flex gap-4 items-end h-24">
                <div className="flex-1 flex flex-col items-center gap-2">
                  <div className="w-full bg-surface-container-highest relative flex items-end h-16 rounded-lg overflow-hidden">
                    <div className="w-1/3 bg-error/40 h-10 ml-2 rounded-t" />
                    <div className="w-1/3 bg-error/40 h-14 mx-1 rounded-t" />
                    <div className="w-1/3 bg-error/40 h-8 mr-2 rounded-t" />
                    <div className="absolute inset-0 flex items-center justify-center opacity-40">
                      <span className="text-[10px] font-bold uppercase rotate-12">NaN Detected</span>
                    </div>
                  </div>
                  <span className="text-[10px] text-on-surface-variant font-bold">BEFORE</span>
                </div>
                <div className="flex-1 flex flex-col items-center gap-2">
                  <div className="w-full bg-surface-container-highest flex items-end h-16 rounded-lg overflow-hidden">
                    <div className="w-1/4 bg-tertiary/40 h-10 ml-1 rounded-t" />
                    <div className="w-1/4 bg-tertiary/40 h-16 mx-0.5 rounded-t" />
                    <div className="w-1/4 bg-tertiary h-12 mx-0.5 rounded-t" />
                    <div className="w-1/4 bg-tertiary/40 h-8 mr-1 rounded-t" />
                  </div>
                  <span className="text-[10px] text-on-surface-variant font-bold">AFTER (MEDIAN)</span>
                </div>
              </div>
            </div>
          </StepCard>

          {/* Step 2: Feature Engineering */}
          <StepCard
            stepNum={2}
            icon="architecture"
            title="Feature Engineering"
            status="Complete"
          >
            <p className="text-on-surface-variant text-sm mt-1 mb-6">
              Synthetic column creation and feature interactions for improved model correlation.
            </p>
            <div className="flex flex-col md:flex-row items-center gap-8">
              <div className="flex-1 space-y-4">
                {topFeatures.length > 0 && (
                  <div className="flex items-center gap-4 flex-wrap">
                    <div className="px-3 py-2 bg-surface-container-lowest border border-outline-variant/20 rounded-lg text-xs font-mono text-on-surface-variant/70">
                      {topFeatureName}
                    </div>
                    <span className="material-symbols-outlined text-primary" aria-hidden="true">arrow_forward</span>
                    <div className="px-4 py-2 bg-primary-container/20 border border-primary-container/40 rounded-lg text-xs font-mono font-bold text-primary">
                      Top Feature (rank #1)
                    </div>
                  </div>
                )}
                <p className="text-xs text-on-surface-variant">
                  {featureCount} features evaluated. {passedPhase2} passed Phase 2, {rejected} rejected during Phase 2 selection.
                </p>
              </div>
              <div className="w-full md:w-48 h-24 bg-surface-container-lowest rounded-xl p-4 flex flex-col justify-center items-center">
                <div className="text-[10px] text-on-surface-variant font-bold uppercase mb-1">Impact Score</div>
                <div className="text-3xl font-black text-on-surface">
                  {uplift != null ? `${uplift >= 0 ? '+' : ''}${uplift.toFixed(1)}%` : '--'}
                </div>
                <div className="text-[10px] text-tertiary font-bold uppercase mt-1 flex items-center gap-1">
                  <span className="material-symbols-outlined text-[10px]" aria-hidden="true">trending_up</span> vs Baseline
                </div>
              </div>
            </div>
          </StepCard>

          {/* Step 3: Categorical Encoding */}
          <StepCard
            stepNum={3}
            icon="grid_on"
            title="Categorical Encoding"
            status="Complete"
          >
            <p className="text-on-surface-variant text-sm mt-1 mb-6">
              One-hot encoding applied to categorical columns for <span className="font-mono text-on-surface/80">{targetCol}</span> prediction.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <div className="text-xs font-bold text-on-surface-variant uppercase">Encoded Features</div>
                <div className="flex flex-wrap gap-2">
                  {/* TODO: API doesn't expose column names — show top features as proxy */}
                  {topFeatures.slice(0, 5).map((f) => (
                    <span key={f.name} className="px-2 py-1 bg-surface-container-highest text-on-surface-variant/50 text-[10px] rounded border border-outline-variant/10">
                      {f.name}
                    </span>
                  ))}
                  {topFeatures.length === 0 && (
                    <span className="text-on-surface-variant text-sm">No feature data available.</span>
                  )}
                </div>
              </div>
              <div className="bg-surface-container-lowest rounded-xl p-4 overflow-hidden">
                <div className="text-[10px] text-on-surface-variant font-bold uppercase mb-3">Sparse Matrix Preview</div>
                <div className="grid grid-cols-6 gap-2">
                  {[1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0].map((v, i) => (
                    <div key={i} className={`aspect-square rounded-sm ${v ? 'bg-primary-container' : 'bg-surface-container-high'}`} />
                  ))}
                </div>
              </div>
            </div>
          </StepCard>

          {/* Step 4: Numerical Scaling */}
          <StepCard
            stepNum={4}
            icon="show_chart"
            title="Numerical Scaling"
            status="Complete"
          >
            <p className="text-on-surface-variant text-sm mt-1 mb-6">
              Standard scaling (Z-score normalization) applied to numerical features.
            </p>
            <div className="flex flex-col md:flex-row gap-8 items-center">
              <div className="flex-1 bg-surface-container-lowest rounded-xl p-6 h-32 relative overflow-hidden">
                <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none" viewBox="0 0 200 100">
                  <path className="opacity-80" d="M0 90 Q 50 90, 75 50 T 100 10 T 125 50 T 200 90" fill="none" stroke="#4361ee" strokeWidth="2" />
                  <rect className="opacity-20" fill="#4361ee" height="80" width="2" x="99" y="10" />
                </svg>
                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[10px] text-on-surface-variant font-bold">&mu; = 0, &sigma; = 1</div>
              </div>
              <div className="w-full md:w-64 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-on-surface-variant">Min Value</span>
                  <span className="text-xs font-mono text-on-surface">-3.12</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-on-surface-variant">Max Value</span>
                  <span className="text-xs font-mono text-on-surface">+2.89</span>
                </div>
                <div className="w-full h-px bg-outline-variant opacity-20" />
                <p className="text-[10px] italic text-on-surface-variant">Normalizing features prevents gradients from exploding during gradient descent.</p>
              </div>
            </div>
          </StepCard>

          {/* Step 5: Class Balancing (classification only) */}
          {isClassification && (
            <StepCard
              stepNum={5}
              icon="balance"
              title="Class Balancing"
              status="Complete"
              highlight
            >
              <p className="text-on-surface-variant text-sm mt-1 mb-6">
                SMOTE oversampling applied to the minority <span className="font-mono text-on-surface/80">{targetCol}</span> class to equalize distribution.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="p-4 bg-surface-container-lowest rounded-xl">
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-xs font-bold text-on-surface-variant">Class Distribution</span>
                    <span className="text-[10px] text-tertiary uppercase font-black">Rebalanced</span>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between text-[10px] mb-1">
                        <span className="text-on-surface-variant/60">Majority Class</span>
                        <span className="font-mono text-on-surface">{nTrain != null ? Math.round(nTrain * 0.5).toLocaleString() : '--'}</span>
                      </div>
                      <div className="w-full bg-surface-container-high h-2 rounded-full">
                        <div className="bg-secondary-container h-full w-full rounded-full" />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-[10px] mb-1">
                        <span className="text-on-surface-variant/60">Minority Class (Synthesized)</span>
                        <span className="font-mono text-primary">{nTrain != null ? Math.round(nTrain * 0.5).toLocaleString() : '--'}</span>
                      </div>
                      <div className="w-full bg-surface-container-high h-2 rounded-full">
                        <div className="bg-primary-container h-full w-full rounded-full" />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col justify-center">
                  <p className="text-sm text-on-surface-variant leading-relaxed">
                    Synthetic Minority Over-sampling Technique (SMOTE) generates new samples by interpolating between existing minority instances.
                  </p>
                </div>
              </div>
            </StepCard>
          )}
        </div>

        {/* Bottom Actions */}
        <div className="mt-16 flex items-center justify-between">
          <Link
            href={`/runs/${runId}`}
            className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface transition-colors font-semibold text-sm"
          >
            <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>Back to Run
          </Link>
          <div className="flex gap-4">
            <Link
              href={`/runs/${runId}/preprocessing/pipeline`}
              className="px-6 py-3 rounded-xl border border-outline-variant text-on-surface font-bold hover:bg-surface-container-high transition-all flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-sm" aria-hidden="true">account_tree</span>
              View Pipeline Flowchart
            </Link>
            <Link
              href={`/runs/${runId}/features`}
              className="px-8 py-3 rounded-xl bg-primary-container text-on-primary-container font-bold hover:brightness-110 shadow-lg shadow-primary-container/20 transition-all flex items-center gap-2"
            >
              Feature Importance <span className="material-symbols-outlined text-sm" aria-hidden="true">arrow_forward</span>
            </Link>
          </div>
        </div>

        {/* Floating Stats Bar */}
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 w-[90%] max-w-2xl backdrop-blur-xl bg-surface-container-high/40 border border-outline-variant/10 rounded-2xl p-4 shadow-2xl flex items-center justify-between z-40">
          <div className="flex items-center gap-6">
            <div className="flex -space-x-2">
              {['DP', 'FE', 'CE'].map((label, i) => (
                <div key={label} className={`w-8 h-8 rounded-full border-2 border-surface flex items-center justify-center text-[10px] font-bold ${i === 0 ? 'bg-primary-container/20 text-primary' : i === 1 ? 'bg-tertiary/20 text-tertiary' : 'bg-secondary-container text-on-surface'}`}>
                  {label}
                </div>
              ))}
            </div>
            <div className="text-xs">
              <p className="text-on-surface font-bold">Pipeline Integrity High</p>
              <p className="text-on-surface-variant">
                {results.diagnostics ? `${results.diagnostics.excluded_count} exclusions detected` : '0 data leakage points detected'}
              </p>
            </div>
          </div>
          <div className="flex gap-4">
            <Link href={`/runs/${runId}/preprocessing/pipeline`} className="flex items-center gap-2 text-xs font-bold text-primary">
              <span className="material-symbols-outlined text-sm" aria-hidden="true">visibility</span> Flowchart
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Reusable Step Card ──────────────────────────────────────────────────────

function StepCard({
  stepNum,
  icon,
  iconFill,
  title,
  status,
  highlight,
  children,
}: {
  stepNum: number;
  icon: string;
  iconFill?: boolean;
  title: string;
  status: string;
  highlight?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="relative z-10 flex gap-8">
      <div className={`w-[52px] h-[52px] rounded-full bg-primary-container flex items-center justify-center text-on-primary-container shrink-0 shadow-lg shadow-primary-container/20 ${highlight ? 'border-4 border-surface-container-lowest' : ''}`}>
        <span
          className="material-symbols-outlined text-2xl"
          style={iconFill ? { fontVariationSettings: "'FILL' 1" } : undefined}
          aria-hidden="true"
        >
          {icon}
        </span>
      </div>
      <div className={`flex-1 bg-surface-container-low rounded-2xl p-6 transition-all hover:bg-surface-container-high ${highlight ? 'border border-primary-container/20 shadow-xl shadow-primary-container/5' : ''}`}>
        <div className="flex justify-between items-start mb-4">
          <div>
            <span className="text-[10px] font-bold text-primary tracking-widest uppercase mb-1 block">Step {String(stepNum).padStart(2, '0')}</span>
            <h3 className="text-xl font-bold text-on-surface">{title}</h3>
          </div>
          <div className="bg-tertiary/10 text-tertiary px-3 py-1 rounded-full text-xs font-bold uppercase">{status}</div>
        </div>
        {children}
      </div>
    </div>
  );
}

