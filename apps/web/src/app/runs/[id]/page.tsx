// SURFACE [S15–S19] — Run Detail Page | Criterion addressed: all
// v6: Stitch dark Observatory UI with 3-tab architecture (Overview/Monitoring/Results).
'use client';

import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { SkeletonLine, SkeletonBlock } from '@/components/SkeletonCard';
import { ErrorAlert } from '@/components/ErrorAlert';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ConnectionStatus } from '@/components/ConnectionStatus';
import { ProgressBar } from '@/components/ProgressBar';
import { PhaseBreakdown } from '@/components/PhaseBreakdown';
import { RunTimeline } from '@/components/RunTimeline';
import { StatusBadge } from '@/components/StatusBadge';
import { ResultsDashboard } from '@/components/ResultsDashboard';
import { useRunMonitoring } from '@/hooks/useRunMonitoring';
import { useAuth } from '@/hooks/useAuth';
import { useState, useEffect } from 'react';
import { api } from '@/lib/api/client';

type RunTab = 'overview' | 'monitoring' | 'results';

function defaultTab(status: string): RunTab {
  if (['RUNNING', 'QUEUED', 'CREATED'].includes(status)) return 'monitoring';
  if (status === 'COMPLETED') return 'results';
  return 'overview';
}

export default function RunDetailPage() {
  const params = useParams();
  const router = useRouter();
  const runId = params.id as string;

  const { authState, authError } = useAuth();
  const {
    run,
    phases,
    results,
    isLoading,
    error,
    resultsError,
    sseConnected,
    sseReconnecting,
    sseLastUpdateAt,
    etaRemainingSecondsLive,
    refetchResults,
  } = useRunMonitoring(runId);

  const [activeTab, setActiveTab] = useState<RunTab>('overview');
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [showAuthBanner, setShowAuthBanner] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [tabInitialized, setTabInitialized] = useState(false);

  useEffect(() => {
    setShowAuthBanner(authState === 'degraded');
  }, [authState]);

  // Auto-select tab on first load and when status transitions
  useEffect(() => {
    if (!run) return;
    if (!tabInitialized) {
      setActiveTab(defaultTab(run.status));
      setTabInitialized(true);
    } else if (run.status === 'COMPLETED' && activeTab === 'monitoring') {
      setActiveTab('results');
    } else if (run.status === 'FAILED' && activeTab === 'monitoring') {
      setActiveTab('overview');
    }
  }, [run?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (error) {
      document.title = 'Error · ARAMIS';
      return;
    }
    if (!run) {
      document.title = 'Run · ARAMIS';
      return;
    }
    const short = run.id.substring(0, 8).toUpperCase();
    const statusSuffix = run.status === 'RUNNING' ? ' — Running' : run.status === 'COMPLETED' ? ' — Completed' : '';
    document.title = `Run #${short}${statusSuffix} · ARAMIS`;
  }, [run?.id, run?.status, error]);

  const handleCancel = async () => {
    if (isCancelling) return;
    setIsCancelling(true);
    try {
      await api.patch(`/runs/${runId}/cancel`);
      setShowCancelDialog(false);
      toast.success('Run cancelled');
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message ?? 'Failed to cancel run';
      toast.error(msg);
    } finally {
      setIsCancelling(false);
    }
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/runs/${runId}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.info('Link copied — valid for logged-in members');
    } catch {
      toast.error('Could not copy link');
    }
  };

  const handleExportPdf = async () => {
    if (!run || !results) return;
    setIsExporting(true);
    toast.info('Generating PDF…');
    try {
      const { exportRunPdf } = await import('@/lib/exportPdf');
      await exportRunPdf(run, results, phases);
      toast.success('PDF downloaded');
    } catch {
      toast.error('PDF export failed');
    } finally {
      setIsExporting(false);
    }
  };

  // ── Loading skeleton ──────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div id="main-content" className="min-h-screen bg-surface p-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <SkeletonLine width="w-6" height="h-5" />
              <SkeletonLine width="w-48" height="h-10" />
              <SkeletonBlock className="w-24 h-7 rounded-full" />
            </div>
            <div className="flex gap-3">
              <SkeletonBlock className="w-24 h-10 rounded-xl" />
              <SkeletonBlock className="w-28 h-10 rounded-xl" />
            </div>
          </div>

          {/* Tab bar skeleton */}
          <div className="flex gap-1 p-1 bg-surface-container-low rounded-xl w-fit">
            {[...Array(3)].map((_, i) => (
              <SkeletonBlock key={i} className="w-28 h-9 rounded-xl" />
            ))}
          </div>

          {/* Bento grid skeleton */}
          <div className="grid grid-cols-12 gap-6">
            <div className="col-span-8">
              <div className="bg-surface-container-low rounded-xl p-8 space-y-4">
                <SkeletonLine width="w-32" height="h-4" />
                <SkeletonLine width="w-full" height="h-4" />
                <SkeletonLine width="w-48" height="h-10" />
              </div>
            </div>
            <div className="col-span-4 space-y-6">
              <div className="bg-surface-container-low rounded-xl p-6 space-y-3">
                <SkeletonLine width="w-24" height="h-3" />
                <SkeletonLine width="w-20" height="h-8" />
              </div>
              <div className="bg-surface-container-low rounded-xl p-6 space-y-3">
                <SkeletonLine width="w-24" height="h-3" />
                <SkeletonLine width="w-20" height="h-8" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div id="main-content" className="min-h-screen bg-surface p-8">
        <div className="max-w-4xl mx-auto">
          <ErrorAlert title="Failed to load run" message={error} onDismiss={() => router.push('/runs')} />
        </div>
      </div>
    );
  }

  if (!run) return null;

  const isActive = run.status === 'RUNNING' || run.status === 'QUEUED' || run.status === 'CREATED';
  const shortId = run.id.substring(0, 8).toUpperCase();

  // Tab visibility rules
  const showMonitoringTab = isActive;
  const showResultsTab = run.status === 'COMPLETED';

  const tabs: Array<{ key: RunTab; label: string; icon: string; visible: boolean }> = [
    { key: 'overview', label: 'Overview', icon: 'grid_view', visible: true },
    { key: 'monitoring', label: 'Monitoring', icon: 'monitoring', visible: showMonitoringTab },
    { key: 'results', label: 'Results', icon: 'analytics', visible: showResultsTab },
  ];

  const runSurfaceLinks: Array<{
    href: string;
    icon: string;
    label: string;
    desc: string;
    visible: boolean;
  }> = [
    {
      href: `/runs/${runId}/config`,
      icon: 'tune',
      label: 'Run Configuration',
      desc: 'Datasets, target, CV strategy and selected model families.',
      visible: true,
    },
    {
      href: `/runs/${runId}/accuracy`,
      icon: 'track_changes',
      label: 'Accuracy Analysis',
      desc: 'Primary score, baseline comparison and focused metric view.',
      visible: showResultsTab,
    },
    {
      href: `/runs/${runId}/analytics`,
      icon: 'insights',
      label: 'Analytics Overview',
      desc: 'Cross-model summary, stability proxies and external score context.',
      visible: showResultsTab,
    },
    {
      href: `/runs/${runId}/champion`,
      icon: 'emoji_events',
      label: 'Champion Model',
      desc: 'Best-model drill-down with metrics and ranked feature highlights.',
      visible: showResultsTab,
    },
    {
      href: `/runs/${runId}/models`,
      icon: 'compare_arrows',
      label: 'Model Comparison',
      desc: 'Side-by-side architecture evaluation.',
      visible: showResultsTab,
    },
    {
      href: `/runs/${runId}/performance`,
      icon: 'speed',
      label: 'Performance Deep-Dive',
      desc: 'Metrics, confusion matrices and evaluation visuals.',
      visible: showResultsTab,
    },
    {
      href: `/runs/${runId}/features`,
      icon: 'data_thresholding',
      label: 'Feature Importance',
      desc: 'Ranked engineered features and supporting drill-downs.',
      visible: showResultsTab,
    },
    {
      href: `/runs/${runId}/preprocessing`,
      icon: 'manufacturing',
      label: 'Preprocessing Pipeline',
      desc: 'Data transformation narrative and preprocessing proxies.',
      visible: showResultsTab,
    },
  ];

  const visibleRunSurfaceLinks = runSurfaceLinks.filter((item) => item.visible);

  return (
    <div id="main-content" className="min-h-screen bg-surface">
      <div className="p-8 space-y-8 max-w-7xl mx-auto w-full">

        {/* ── Page Header ────────────────────────────────────────── */}
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <Link href="/runs" className="text-on-surface-variant/40 hover:text-on-surface transition-colors">
                <span className="material-symbols-outlined text-lg" aria-hidden="true">arrow_back</span>
              </Link>
              <span className="text-on-surface-variant/40 text-xs font-bold uppercase tracking-widest">Experiment Run</span>
            </div>
            <div className="flex items-center gap-4 mb-2">
              <h1 className="text-3xl md:text-4xl font-extrabold font-headline tracking-tighter text-on-surface">
                #{shortId}
              </h1>
              <div aria-live="polite" aria-atomic="true">
                <StatusBadge status={run.status} />
              </div>
            </div>
            <p className="text-on-surface-variant/60 text-sm">
              {run.trainDatasetName ?? run.trainDatasetId.substring(0, 12)} · {run.taskType} · {run.metric.toUpperCase()}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <ConnectionStatus
              isConnected={sseConnected}
              isReconnecting={sseReconnecting}
              lastUpdateAt={sseLastUpdateAt}
            />

            <button
              type="button"
              onClick={handleShare}
              className="px-4 py-2.5 rounded-xl bg-surface-container-high text-on-surface font-semibold text-sm flex items-center gap-2 hover:bg-surface-bright transition-all active:scale-95"
            >
              <span className="material-symbols-outlined text-lg" aria-hidden="true">share</span>
              Share
            </button>

            {visibleRunSurfaceLinks.length > 0 && (
              <button
                type="button"
                onClick={handleExportPdf}
                disabled={isExporting || !results}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-br from-primary to-primary-container text-on-primary font-bold text-sm flex items-center gap-2 shadow-lg shadow-primary-container/20 hover:scale-[1.02] transition-all disabled:opacity-50 active:scale-95"
              >
                <span className="material-symbols-outlined text-lg" aria-hidden="true">picture_as_pdf</span>
                {isExporting ? 'Exporting…' : 'Export PDF'}
              </button>
            )}

            {authState === 'authenticated' && isActive && (
              <button
                type="button"
                onClick={() => setShowCancelDialog(true)}
                disabled={isCancelling}
                className="px-5 py-2.5 rounded-xl bg-surface-container-high hover:bg-error/10 text-error font-bold text-sm flex items-center gap-2 transition-all disabled:opacity-50 active:scale-95 group"
              >
                <span className="material-symbols-outlined text-lg group-hover:scale-110 transition-transform" aria-hidden="true">cancel</span>
                {isCancelling ? 'Cancelling…' : 'Cancel Run'}
              </button>
            )}
          </div>
        </div>

        {showAuthBanner && (
          <ErrorAlert
            title="Session check failed"
            message={authError ?? 'Unable to verify your session.'}
            onDismiss={() => setShowAuthBanner(false)}
          />
        )}

        {/* ── Tab Bar ────────────────────────────────────────────── */}
        <div className="flex items-center p-1 bg-surface-container-low rounded-xl w-fit" role="tablist" aria-label="Run detail tabs">
          {tabs.filter((t) => t.visible).map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.key}
              aria-controls={`panel-${tab.key}`}
              onClick={() => setActiveTab(tab.key)}
              className={`px-5 py-2.5 rounded-xl text-sm font-medium transition-all active:scale-95 flex items-center gap-2 ${
                activeTab === tab.key
                  ? 'bg-surface-container-high text-primary font-semibold'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-lg" aria-hidden="true">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {/* ── Tab Panels ─────────────────────────────────────────── */}

        {activeTab !== 'overview' && visibleRunSurfaceLinks.length > 0 && (
          <div className="flex flex-wrap gap-2" aria-label="Run surface links">
            {visibleRunSurfaceLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex items-center gap-2 rounded-xl border border-outline-variant/10 bg-surface-container-low px-4 py-2.5 text-sm font-medium text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-all active:scale-95"
              >
                <span className="material-symbols-outlined text-base" aria-hidden="true">{item.icon}</span>
                {item.label}
              </Link>
            ))}
          </div>
        )}

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div id="panel-overview" role="tabpanel" className="space-y-8">
            {/* Bento info cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-surface-container-low p-6 rounded-xl flex flex-col justify-between border-l-4 border-primary">
                <span className="text-[10px] font-bold text-on-surface-variant/40 uppercase tracking-widest">Dataset</span>
                <div className="mt-4">
                  <h3 className="text-sm font-bold text-on-surface truncate">{run.trainDatasetName ?? run.trainDatasetId.substring(0, 16)}</h3>
                  <p className="text-xs text-on-surface-variant/40 mt-1 font-mono">{run.trainDatasetId.substring(0, 12)}</p>
                </div>
              </div>
              <div className="bg-surface-container-low p-6 rounded-xl flex flex-col justify-between">
                <span className="text-[10px] font-bold text-on-surface-variant/40 uppercase tracking-widest">Task Type</span>
                <div className="mt-4">
                  <h3 className="text-sm font-bold text-on-surface capitalize">{run.taskType}</h3>
                  <p className="text-xs text-on-surface-variant/40 mt-1">
                    {Array.isArray(run.modelFamilies) && run.modelFamilies.length > 0
                      ? `${run.modelFamilies.length} model${run.modelFamilies.length > 1 ? 's' : ''}`
                      : '—'}
                  </p>
                </div>
              </div>
              <div className="bg-surface-container-low p-6 rounded-xl flex flex-col justify-between">
                <span className="text-[10px] font-bold text-on-surface-variant/40 uppercase tracking-widest">Primary Metric</span>
                <div className="mt-4 flex items-baseline gap-2">
                  {run.bestScore != null ? (
                    <h3 className="text-2xl font-black text-tertiary font-mono">{run.bestScore.toFixed(4)}</h3>
                  ) : (
                    <h3 className="text-2xl font-black text-on-surface-variant/40 font-mono">—</h3>
                  )}
                  <span className="text-xs font-mono text-on-surface-variant/40">{run.metric.toUpperCase()}</span>
                </div>
              </div>
              <div className="bg-surface-container-low p-6 rounded-xl flex flex-col justify-between">
                <span className="text-[10px] font-bold text-on-surface-variant/40 uppercase tracking-widest">Timing</span>
                <div className="mt-4">
                  <h3 className="text-sm font-bold text-on-surface">{new Date(run.createdAt).toLocaleDateString()}</h3>
                  <p className="text-xs text-on-surface-variant/40 mt-1">
                    {new Date(run.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    {' → '}
                    {run.status === 'COMPLETED' || run.status === 'FAILED'
                      ? new Date(run.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                      : 'In progress'}
                  </p>
                </div>
              </div>
            </div>

            {/* Configuration grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-surface-container-low p-8 rounded-xl">
                <div className="flex items-center gap-2 mb-6">
                  <span className="material-symbols-outlined text-sm text-on-surface-variant/40" aria-hidden="true">tune</span>
                  <h2 className="text-sm font-extrabold uppercase tracking-[0.15em] text-on-surface-variant/40">Configuration</h2>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <ConfigCard label="Target Column" value={run.targetColumn} />
                  <ConfigCard label="Metric" value={run.metric.toUpperCase()} />
                  <ConfigCard label="CV Strategy" value={run.cvStrategy ? run.cvStrategy.replace(/_/g, ' ') : '—'} />
                  <ConfigCard label="Models" value={
                    Array.isArray(run.modelFamilies) && run.modelFamilies.length > 0
                      ? run.modelFamilies.join(', ')
                      : '—'
                  } />
                </div>
              </div>

              <div className="bg-surface-container-low p-8 rounded-xl">
                <div className="flex items-center gap-2 mb-6">
                  <span className="material-symbols-outlined text-sm text-on-surface-variant/40" aria-hidden="true">database</span>
                  <h2 className="text-sm font-extrabold uppercase tracking-[0.15em] text-on-surface-variant/40">Dataset &amp; IDs</h2>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <ConfigCard label="Train Dataset" value={run.trainDatasetId} mono />
                  <ConfigCard label="Test Dataset" value={run.testDatasetId || '—'} mono />
                  <ConfigCard label="Created" value={new Date(run.createdAt).toLocaleString()} />
                  <ConfigCard label="Updated" value={new Date(run.updatedAt).toLocaleString()} />
                </div>
              </div>
            </div>

            {/* Status-specific banners */}
            {(run.status === 'QUEUED' || run.status === 'CREATED') && (
              <div className="p-4 bg-secondary/10 rounded-xl text-sm text-secondary flex items-center gap-3">
                <span className="material-symbols-outlined" aria-hidden="true">schedule</span>
                {run.status === 'QUEUED'
                  ? 'This run is queued and will start shortly.'
                  : 'This run has been created and will be queued for processing.'}
              </div>
            )}

            {run.status === 'FAILED' && (
              <div className="p-5 bg-error-container rounded-xl">
                <div className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-on-error-container mt-0.5" aria-hidden="true">error</span>
                  <div className="space-y-3 min-w-0">
                    <div>
                      <h3 className="text-base font-semibold text-on-error-container">Execution failed</h3>
                      <p className="text-sm text-on-error-container/80 mt-1">
                        {run.errorMessage ?? 'This run encountered an error during processing.'}
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <ConfigCard label="Error Code" value={run.errorCode ?? 'Not provided'} mono />
                      <ConfigCard label="Recovery" value="Review worker logs or relaunch after fixing the input/configuration." />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {run.status === 'CANCELLED' && (
              <div className="p-4 bg-surface-container-high rounded-xl text-sm text-on-surface-variant/60 flex items-center gap-3">
                <span className="material-symbols-outlined" aria-hidden="true">cancel</span>
                This run was cancelled.
              </div>
            )}

            {/* Phase breakdown — visible for all states with phases */}
            {['RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED'].includes(run.status) && (
              <PhaseBreakdown runId={run.id} runStatus={run.status} phases={phases} />
            )}

            {/* Analytics sub-routes — only if COMPLETED */}
            {run.status === 'COMPLETED' && (
              <div className="bg-surface-container-low rounded-xl p-8">
                <h2 className="text-sm font-extrabold uppercase tracking-[0.15em] text-on-surface-variant/40 mb-6 flex items-center gap-2">
                  <span className="material-symbols-outlined text-sm" aria-hidden="true">insights</span>
                  Explore Run
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {visibleRunSurfaceLinks.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="group p-4 bg-surface-container rounded-xl hover:bg-surface-container-high transition-all"
                    >
                      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary mb-3 group-hover:scale-110 transition-transform">
                        <span className="material-symbols-outlined" aria-hidden="true">{item.icon}</span>
                      </div>
                      <h4 className="text-sm font-bold text-on-surface mb-1">{item.label}</h4>
                      <p className="text-xs text-on-surface-variant/40">{item.desc}</p>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* MONITORING TAB */}
        {activeTab === 'monitoring' && isActive && (
          <div id="panel-monitoring" role="tabpanel" className="space-y-8">
            {/* Global Progress */}
            <div className="bg-surface-container-low rounded-xl p-8 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-8 opacity-10">
                <span className="material-symbols-outlined text-[120px]" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">query_stats</span>
              </div>
              <div className="relative z-10">
                <ProgressBar
                  progress_percent={run.progressPercent ?? undefined}
                  current_phase={run.currentPhase ?? undefined}
                  status={run.status}
                  eta_remaining_seconds={etaRemainingSecondsLive ?? run.etaRemainingSeconds}
                  eta_total_seconds={run.etaTotalSeconds}
                  eta_confidence={run.etaConfidence}
                />
              </div>
            </div>

            {/* Run Timeline + Phase Breakdown */}
            {phases.length > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7">
                  <PhaseBreakdown runId={run.id} runStatus={run.status} phases={phases} />
                </div>
                <div className="lg:col-span-5">
                  <div className="bg-surface-container-low rounded-xl p-8">
                    <h3 className="text-lg font-headline font-bold mb-6 flex items-center gap-3">
                      <span className="material-symbols-outlined text-primary" aria-hidden="true">analytics</span>
                      Sequence Timeline
                    </h3>
                    <RunTimeline phases={phases} />
                  </div>
                </div>
              </div>
            )}

            {/* Queued/Created info */}
            {(run.status === 'QUEUED' || run.status === 'CREATED') && (
              <div className="p-6 bg-secondary/10 rounded-xl text-sm text-secondary flex items-center gap-3">
                <span className="material-symbols-outlined" aria-hidden="true">schedule</span>
                <div>
                  <p className="font-bold">
                    {run.status === 'QUEUED' ? 'Run queued' : 'Run created'}
                  </p>
                  <p className="text-secondary/70 mt-0.5">
                    {run.status === 'QUEUED'
                      ? 'Waiting for available compute resources. Training will begin shortly.'
                      : 'This run has been created and will be queued for processing.'}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* RESULTS TAB */}
        {activeTab === 'results' && run.status === 'COMPLETED' && (
          <div id="panel-results" role="tabpanel" className="space-y-8">
            {results ? (
              <ResultsDashboard run={run} results={results} phases={phases} />
            ) : resultsError ? (
              <ErrorAlert
                title="Results temporarily unavailable"
                message={resultsError}
                onRetry={() => void refetchResults()}
              />
            ) : (
              <div className="bg-surface-container-low rounded-xl p-12 text-center">
                <div className="w-8 h-8 border-2 border-surface-container-highest border-t-primary-container rounded-full animate-spin mx-auto mb-4" />
                <p className="text-on-surface-variant/40 text-sm">Loading results…</p>
              </div>
            )}

            {/* Execution timeline section */}
            {results && phases.length > 0 && (
              <div className="bg-surface-container rounded-xl overflow-hidden">
                <div className="p-8">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-bold font-headline text-on-surface">Execution Timeline</h3>
                    <div className="flex items-center gap-4 text-xs font-medium text-on-surface-variant/40">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-tertiary" aria-hidden="true" />
                        Completed
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-on-surface-variant/20" aria-hidden="true" />
                        Skipped
                      </span>
                    </div>
                  </div>
                  <RunTimeline phases={phases} />
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 border-t border-outline-variant/10">
                  <div className="p-6 border-r border-outline-variant/10">
                    <h4 className="text-xs font-bold text-on-surface-variant/40 uppercase mb-2">Task Type</h4>
                    <p className="text-lg font-bold text-on-surface capitalize">{run.taskType}</p>
                  </div>
                  <div className="p-6 border-r border-outline-variant/10">
                    <h4 className="text-xs font-bold text-on-surface-variant/40 uppercase mb-2">Metric</h4>
                    <p className="text-lg font-bold text-on-surface">{run.metric.toUpperCase()}</p>
                  </div>
                  <div className="p-6 border-r border-outline-variant/10">
                    <h4 className="text-xs font-bold text-on-surface-variant/40 uppercase mb-2">CV Strategy</h4>
                    <p className="text-lg font-bold text-on-surface">{run.cvStrategy ? run.cvStrategy.replace(/_/g, ' ') : '—'}</p>
                  </div>
                  <div className="p-6">
                    <h4 className="text-xs font-bold text-on-surface-variant/40 uppercase mb-2">Started</h4>
                    <p className="text-lg font-bold text-on-surface font-mono">{new Date(run.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

      </div>

      <ConfirmDialog
        isOpen={showCancelDialog}
        title="Cancel Run"
        message={`Cancel run #${shortId}? This action cannot be undone.`}
        confirmText="Cancel Run"
        isDangerous
        isLoading={isCancelling}
        onConfirm={handleCancel}
        onCancel={() => setShowCancelDialog(false)}
      />
    </div>
  );
}

function ConfigCard({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="bg-surface-container p-4 rounded-xl hover:bg-surface-bright transition-colors">
      <p className="text-[10px] font-bold text-on-surface-variant/40 mb-1 uppercase tracking-wider">{label}</p>
      <p className={`text-sm font-bold text-on-surface break-all ${mono ? 'font-mono text-xs' : ''}`}>
        {value || '—'}
      </p>
    </div>
  );
}
