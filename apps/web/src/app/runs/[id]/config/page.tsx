// SURFACE [S16] — Run Configuration Detail Page | Criterion addressed: 1, 2, 3
// Displays full configuration of an existing run in Stitch dark bento grid layout.
'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { api, mapRun, type Run } from '@/lib/api/client';
import { DemoNotice } from '@/components/DemoNotice';
import { StatusBadge } from '@/components/StatusBadge';
import { SkeletonBlock } from '@/components/SkeletonCard';
import { ErrorAlert } from '@/components/ErrorAlert';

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

// ── CV strategy display ─────────────────────────────────────────────────────
const CV_LABELS: Record<string, { label: string; icon: string }> = {
  kfold: { label: 'K-Fold', icon: 'layers' },
  stratified_kfold: { label: 'Stratified K-Fold', icon: 'shuffle' },
  timeseries: { label: 'Time-Series Split', icon: 'schedule' },
  holdout: { label: 'Hold-out', icon: 'vertical_split' },
};

function formatDuration(totalSeconds: number | null): string {
  if (totalSeconds == null || totalSeconds <= 0) return '--';
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

function formatMetricName(metric: string): string {
  return metric
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function RunConfigPage() {
  const params = useParams<{ id: string }>();
  const runId = params.id;
  const router = useRouter();
  const { isLoading: isAuthLoading, isAuthenticated, authState } = useAuth();

  const [run, setRun] = useState<Run | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
const fetchRun = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const raw = await api.get<Record<string, unknown>>(`/runs/detail/${runId}`);
      setRun(mapRun(raw));
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message ?? 'Failed to load run configuration';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [runId]);

  useEffect(() => {
    if (!isAuthLoading && isAuthenticated) fetchRun();
  }, [isAuthLoading, isAuthenticated, fetchRun]);

  useEffect(() => {
    document.title = run
      ? `Config · Run ${run.id.slice(0, 8)} · ARAMIS`
      : 'Configuration · ARAMIS';
  }, [run]);

  // ── Loading guard ─────────────────────────────────────────────────────────
  if (isAuthLoading || isLoading) {
    return (
      <div className="min-h-screen bg-surface-container-lowest">
        <div className="max-w-7xl mx-auto px-8 py-10 space-y-6">
          <SkeletonBlock className="h-24 w-full" />
          <div className="grid grid-cols-12 gap-6">
            <SkeletonBlock className="col-span-8 h-64" />
            <SkeletonBlock className="col-span-4 h-64" />
            <SkeletonBlock className="col-span-4 h-48" />
            <SkeletonBlock className="col-span-8 h-48" />
          </div>
        </div>
      </div>
    );
  }

  // ── Error state ───────────────────────────────────────────────────────────
  if (error) {
    return (
      <div className="min-h-screen bg-surface-container-lowest flex items-center justify-center p-8">
        <div className="max-w-md w-full">
          <ErrorAlert
            title="Configuration Unavailable"
            message={error}
            onRetry={fetchRun}
          />
        </div>
      </div>
    );
  }

  if (!run) return null;

  const cvInfo = CV_LABELS[run.cvStrategy] ?? { label: run.cvStrategy, icon: 'help' };

  // ── Main layout ───────────────────────────────────────────────────────────
  return (
    <div id="main-content" className="min-h-screen bg-surface-container-lowest">
      <div className="max-w-7xl mx-auto px-8 py-10">

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div className="mb-10">
          <div className="flex items-center gap-4 mb-6">
            <Link
              href={`/runs/${runId}`}
              className="w-10 h-10 rounded-xl bg-surface-container-low flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-all active:scale-95"
              aria-label="Back to run"
            >
              <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>
            </Link>
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-3xl font-extrabold font-headline tracking-tight text-on-surface">Run Configuration</h1>
                <StatusBadge status={run.status} />
              </div>
              <p className="text-sm text-on-surface-variant/60 font-mono">
                ID: {run.id} &middot; Created {new Date(run.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
              </p>
            </div>
          </div>
        </div>

        {/* ── Bento Grid ──────────────────────────────────────────────────── */}
        <DemoNotice
          tone="proxy"
          title="Configuration only"
          message="This page shows run metadata and saved configuration fields. Backend payloads do not expose the compute runtime, cluster or framework details, so infrastructure claims are intentionally omitted."
          className="mb-8"
        />

        <div className="grid grid-cols-12 gap-6">

          {/* ── Dataset Specifications (8-col) ─────────────────────────────── */}
          <section className="col-span-12 lg:col-span-8 bg-surface-container-low rounded-2xl p-8">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 rounded-lg bg-primary-container/20 flex items-center justify-center text-primary-container">
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">database</span>
              </div>
              <div>
                <h3 className="text-xl font-bold font-headline text-on-surface">Dataset Specifications</h3>
                <p className="text-sm text-on-surface-variant/70">Training data configuration and structure.</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <ConfigField label="Source Name" value={run.trainDatasetName ?? 'Unknown'} icon="description" />
              <ConfigField label="Target Column" value={run.targetColumn} icon="target" mono />
              <ConfigField label="Task Type" value={run.taskType === 'classification' ? 'Classification' : 'Regression'} icon="category" />
              <ConfigField label="Test Dataset" value={run.testDatasetId ? `ID: ${run.testDatasetId.slice(0, 12)}…` : 'None'} icon="quiz" mono />
            </div>
          </section>

          {/* ── Environment (4-col) ────────────────────────────────────────── */}
          <section className="col-span-12 lg:col-span-4 bg-surface-container-low rounded-2xl p-8">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 rounded-lg bg-tertiary/10 flex items-center justify-center text-tertiary">
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">info</span>
              </div>
              <div>
                <h3 className="text-xl font-bold font-headline text-on-surface">Run Metadata</h3>
              </div>
            </div>

            <div className="space-y-5">
              <ConfigField label="Run ID" value={run.id} icon="fingerprint" mono />
              <ConfigField label="Status" value={run.status} icon="flag" />
              <ConfigField label="Created" value={new Date(run.createdAt).toLocaleString()} icon="schedule" />
              <ConfigField label="Last Updated" value={new Date(run.updatedAt).toLocaleString()} icon="update" />
            </div>
          </section>

          {/* ── Primary Settings (4-col) ───────────────────────────────────── */}
          <section className="col-span-12 lg:col-span-4 bg-surface-container-low rounded-2xl p-8">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 rounded-lg bg-secondary-container/20 flex items-center justify-center text-secondary">
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">tune</span>
              </div>
              <div>
                <h3 className="text-xl font-bold font-headline text-on-surface">Primary Settings</h3>
              </div>
            </div>

            <div className="space-y-5">
              {/* Optimization Metric */}
              <div className="bg-surface-container-high rounded-xl p-4">
                <div className="text-[10px] uppercase tracking-widest text-on-surface-variant/50 font-headline mb-2">Optimization Metric</div>
                <div className="flex items-center justify-between">
                  <span className="text-on-surface font-bold">{formatMetricName(run.metric)}</span>
                  {run.bestScore != null && (
                    <span className="font-mono text-tertiary text-sm">{run.bestScore.toFixed(5)}</span>
                  )}
                </div>
              </div>

              {/* CV Strategy */}
              <div className="bg-surface-container-high rounded-xl p-4">
                <div className="text-[10px] uppercase tracking-widest text-on-surface-variant/50 font-headline mb-2">Cross-Validation</div>
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-primary text-lg" aria-hidden="true">{cvInfo.icon}</span>
                  <span className="text-on-surface font-bold">{cvInfo.label}</span>
                </div>
              </div>

              {/* Duration */}
              <div className="bg-surface-container-high rounded-xl p-4">
                <div className="text-[10px] uppercase tracking-widest text-on-surface-variant/50 font-headline mb-2">Estimated Duration</div>
                <div className="text-on-surface font-mono font-bold">
                  {formatDuration(run.etaTotalSeconds)}
                </div>
              </div>
            </div>
          </section>

          {/* ── Model Families (8-col) ─────────────────────────────────────── */}
          <section className="col-span-12 lg:col-span-8 bg-surface-container-low rounded-2xl p-8">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 rounded-lg bg-primary-container/20 flex items-center justify-center text-primary-container">
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">model_training</span>
              </div>
              <div>
                <h3 className="text-xl font-bold font-headline text-on-surface">Model Families</h3>
                <p className="text-sm text-on-surface-variant/70">
                  {run.modelFamilies.length} model{run.modelFamilies.length !== 1 ? 's' : ''} selected for training.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              {run.modelFamilies.map((family) => {
                const icon = MODEL_ICONS[family] ?? 'science';
                const label = family
                  .replace(/_/g, ' ')
                  .replace(/\b\w/g, (c) => c.toUpperCase());
                return (
                  <div
                    key={family}
                    className="flex items-center gap-2.5 px-4 py-2.5 bg-surface-container-high rounded-xl ring-1 ring-outline-variant/15"
                  >
                    <span className="material-symbols-outlined text-primary text-lg" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">{icon}</span>
                    <span className="text-sm font-semibold text-on-surface">{label}</span>
                    <span className="material-symbols-outlined text-tertiary text-sm" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">verified</span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* ── Run Progress Summary (full-width gradient card) ─────────────── */}
          {(run.progressPercent != null || run.currentPhase) && (
            <section className="col-span-12 bg-gradient-to-br from-primary-container to-inverse-primary rounded-2xl p-8 text-on-primary-container relative overflow-hidden">
              <div className="relative z-10">
                <div className="flex items-center gap-4 mb-6">
                  <span className="material-symbols-outlined text-2xl" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">monitoring</span>
                  <h3 className="text-xl font-bold font-headline">Execution Progress</h3>
                </div>

                <div className="grid grid-cols-3 gap-8">
                  <div>
                    <div className="text-[10px] uppercase tracking-widest opacity-60 font-headline mb-1">Progress</div>
                    <div className="font-mono text-2xl font-bold">{run.progressPercent ?? 0}%</div>
                  </div>
                  <div className="border-x border-white/10 px-4">
                    <div className="text-[10px] uppercase tracking-widest opacity-60 font-headline mb-1">Current Phase</div>
                    <div className="font-mono text-sm">{run.currentPhase ?? 'N/A'}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-widest opacity-60 font-headline mb-1">ETA Remaining</div>
                    <div className="font-mono text-sm">{formatDuration(run.etaRemainingSeconds)}</div>
                  </div>
                </div>

                {/* Progress bar */}
                {run.progressPercent != null && (
                  <div className="mt-6 w-full h-2 bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-white/40 rounded-full transition-all duration-500"
                      style={{ width: `${run.progressPercent}%` }}
                    />
                  </div>
                )}
              </div>

              <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-white/10 rounded-full blur-3xl" />
            </section>
          )}
        </div>

        {/* ── Footer actions ──────────────────────────────────────────────── */}
        <div className="mt-10 flex items-center gap-4 border-t border-outline-variant/10 pt-8">
          <Link
            href={`/runs/${runId}`}
            className="flex items-center gap-2 text-on-surface-variant hover:text-on-surface transition-colors font-semibold text-sm"
          >
            <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>
            Back to Run
          </Link>
        </div>
      </div>
    </div>
  );
}

// ── Reusable config field component ──────────────────────────────────────────

function ConfigField({
  label,
  value,
  icon,
  mono = false,
}: {
  label: string;
  value: string;
  icon: string;
  mono?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <span className="material-symbols-outlined text-on-surface-variant/50 text-sm" aria-hidden="true">{icon}</span>
        <span className="text-[10px] uppercase tracking-widest text-on-surface-variant/50 font-headline">{label}</span>
      </div>
      <p className={`text-on-surface font-bold ${mono ? 'font-mono text-sm' : ''}`}>{value}</p>
    </div>
  );
}

