// SURFACE [S3–S7] — Runs Dashboard | Criterion addressed: 1, 2, 3
// v5: Stitch dark Observatory UI, pill tab bar, icon-action table rows.
'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { SkeletonLine, SkeletonBlock } from '@/components/SkeletonCard';
import { ErrorAlert } from '@/components/ErrorAlert';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { StatusBadge } from '@/components/StatusBadge';
import { RunKPIs } from '@/components/RunKPIs';
import { useAuth } from '@/hooks/useAuth';
import { api, mapRun } from '@/lib/api/client';
import type { Run } from '@/lib/api/client';
import { canAccessProtectedRoute, mutationAllowedForAuthState } from '@/lib/auth-state';
import { useNotifications } from '@/contexts/NotificationsContext';
import { sortRuns } from './runs-list-utils';

type TabFilter = 'ALL' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';

const TAB_CONFIG: Array<{ key: TabFilter; label: string; statusMatch: string[] }> = [
  { key: 'ALL',       label: 'All',       statusMatch: [] },
  { key: 'RUNNING',   label: 'Active',    statusMatch: ['RUNNING', 'QUEUED', 'CREATED'] },
  { key: 'COMPLETED', label: 'Completed', statusMatch: ['COMPLETED'] },
  { key: 'FAILED',    label: 'Failed',    statusMatch: ['FAILED'] },
  { key: 'CANCELLED', label: 'Cancelled', statusMatch: ['CANCELLED'] },
];

export default function RunsListPage() {
  const router = useRouter();
  const { user, logout, isLoading: isAuthLoading, isAuthenticated, authState, authError } = useAuth();
  const { addNotification } = useNotifications();

  const [runs, setRuns] = useState<Run[]>([]);
  const [totalRuns, setTotalRuns] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const PAGE_SIZE = 50;
  const [activeTab, setActiveTab] = useState<TabFilter>('ALL');
  const [sortBy, setSortBy] = useState<'created' | 'updated' | 'score'>('created');
  const [searchQuery, setSearchQuery] = useState('');
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deletingRunId, setDeletingRunId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showAuthBanner, setShowAuthBanner] = useState(false);
  const [consecutiveErrors, setConsecutiveErrors] = useState(0);

  useEffect(() => {
    document.title = 'Runs · ARAMIS';
  }, []);
  useEffect(() => {
    setShowAuthBanner(authState === 'degraded');
  }, [authState]);

  const fetchRuns = async () => {
    try {
      const res = await api.get<{ total: number; runs: unknown[] }>(`/runs?limit=${PAGE_SIZE}`);
      const mapped = res.runs.map((r) => mapRun(r as Record<string, unknown>));
      setRuns((prev) => {
        const newById = new Map(mapped.map((r) => [r.id, r]));
        const updatedPrev = prev.map((r) => {
          const updated = newById.get(r.id) ?? r;
          if (r.status !== 'COMPLETED' && updated.status === 'COMPLETED') {
            toast.success(`Run ${updated.id.slice(0, 8)} completed`);
            addNotification(`Run ${updated.id.slice(0, 8)} completed`, 'success');
          }
          return updated;
        });
        const existingIds = new Set(prev.map((r) => r.id));
        const brandNew = mapped.filter((r) => !existingIds.has(r.id));
        return [...brandNew, ...updatedPrev];
      });
      setTotalRuns(res.total);
      setOffset(PAGE_SIZE);
      setHasMore(mapped.length === PAGE_SIZE);
      setError(null);
      setConsecutiveErrors(0);
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message ?? 'Failed to load runs';
      setError(msg);
      setConsecutiveErrors((n) => n + 1);
    } finally {
      setIsLoading(false);
    }
  };

  const loadMoreRuns = async () => {
    if (isLoadingMore) return;
    setIsLoadingMore(true);
    try {
      const res = await api.get<{ total: number; runs: unknown[] }>(`/runs?limit=${PAGE_SIZE}&offset=${offset}`);
      const mapped = res.runs.map((r) => mapRun(r as Record<string, unknown>));
      setRuns((prev) => [...prev, ...mapped]);
      setTotalRuns(res.total);
      setOffset((prev) => prev + PAGE_SIZE);
      setHasMore(mapped.length === PAGE_SIZE);
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message ?? 'Failed to load more runs';
      toast.error(msg);
    } finally {
      setIsLoadingMore(false);
    }
  };

  useEffect(() => {
    if (isAuthLoading || !canAccessProtectedRoute(authState, isAuthenticated)) return;

    void fetchRuns();

    // Exponential backoff: 10s base, doubles per consecutive error, capped at 60s
    const backoffDelay = Math.min(10_000 * Math.pow(2, consecutiveErrors), 60_000);
    let interval: ReturnType<typeof setInterval> | null = setInterval(fetchRuns, backoffDelay);

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (interval) { clearInterval(interval); interval = null; }
      } else {
        void fetchRuns();
        interval = setInterval(fetchRuns, backoffDelay);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      if (interval) clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isAuthLoading, isAuthenticated, authState, consecutiveErrors]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleDelete = async () => {
    if (!mutationAllowedForAuthState(authState)) {
      toast.error('Run deletion is unavailable while authentication is degraded.');
      return;
    }
    if (!deletingRunId || isDeleting) return;
    setIsDeleting(true);
    try {
      await api.delete(`/runs/${deletingRunId}`);
      setRuns((prev) => prev.filter((r) => r.id !== deletingRunId));
      toast.success('Run deleted');
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message ?? 'Failed to delete run';
      toast.error(msg);
    } finally {
      setIsDeleting(false);
      setShowDeleteDialog(false);
      setDeletingRunId(null);
    }
  };

  // ── Filtering + sorting (memoised, spec 12.2) ──────────────────────────────
  const tabConfig = TAB_CONFIG.find((t) => t.key === activeTab)!;
  const tabCounts = useMemo(
    () =>
      Object.fromEntries(
        TAB_CONFIG.map((tab) => [
          tab.key,
          tab.key === 'ALL'
            ? (totalRuns ?? runs.length)
            : runs.filter((r) => tab.statusMatch.includes(r.status)).length,
        ])
      ),
    [runs, totalRuns]
  );

  const scoreSortComparable = useMemo(() => {
    const metricSet = new Set(
      runs
        .filter((r) => r.bestScore !== null && r.bestScore !== undefined)
        .map((r) => r.metric.toLowerCase())
    );
    return metricSet.size <= 1;
  }, [runs]);

  const lastCompleted = useMemo(
    () => runs.find((r) => r.status === 'COMPLETED'),
    [runs]
  );

  const filteredRuns = useMemo(() => {
    let result = activeTab === 'ALL' ? runs : runs.filter((r) => tabConfig.statusMatch.includes(r.status));

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (r) =>
          (r.trainDatasetName ?? r.trainDatasetId).toLowerCase().includes(q) ||
          r.targetColumn.toLowerCase().includes(q) ||
          r.taskType.toLowerCase().includes(q) ||
          r.id.toLowerCase().includes(q)
      );
    }

    return sortRuns(result as unknown as Parameters<typeof sortRuns>[0], sortBy) as Run[];
  }, [runs, activeTab, sortBy, searchQuery, tabConfig]);

  useEffect(() => {
    if (sortBy === 'score' && !scoreSortComparable) {
      setSortBy('created');
      toast.info('Sort reset — scores span multiple metrics');
    }
  }, [sortBy, scoreSortComparable]);

  // ── Loading / error states ──────────────────────────────────────────────────
  if (isAuthLoading || (canAccessProtectedRoute(authState, isAuthenticated) && isLoading)) {
    return (
      <div id="main-content" className="min-h-screen bg-surface p-8">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Header skeleton */}
          <div className="flex items-center justify-between">
            <SkeletonLine width="w-32" height="h-8" />
            <SkeletonLine width="w-36" height="h-10" />
          </div>

          {/* KPI bar skeleton */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-surface-container-low rounded-xl p-6 space-y-3">
                <SkeletonLine width="w-20" height="h-3" />
                <SkeletonLine width="w-16" height="h-8" />
                <SkeletonLine width="w-24" height="h-3" />
              </div>
            ))}
          </div>

          {/* Tab bar skeleton */}
          <div className="flex gap-1 p-1 bg-surface-container-low rounded-xl w-fit">
            {[...Array(5)].map((_, i) => (
              <SkeletonBlock key={i} className="w-20 h-9 rounded-xl" />
            ))}
          </div>

          {/* Table skeleton */}
          <div className="bg-surface-container-low rounded-xl overflow-hidden">
            <div className="bg-surface-container-high/30 px-6 py-4 flex gap-6">
              {[...Array(6)].map((_, i) => (
                <SkeletonLine key={i} width="w-20" height="h-3" />
              ))}
            </div>
            {[...Array(5)].map((_, i) => (
              <div key={i} className="px-6 py-5 flex items-center gap-6 border-t border-white/[0.03]">
                <SkeletonLine width="w-24" height="h-5" />
                <SkeletonLine width="w-36" height="h-4" />
                <SkeletonLine width="w-20" height="h-5" />
                <SkeletonLine width="w-16" height="h-4" />
                <SkeletonLine width="w-28" height="h-4" />
                <SkeletonLine width="w-16" height="h-4" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const deletingRun = runs.find((r) => r.id === deletingRunId);

  return (
    <div id="main-content" className="min-h-screen bg-surface">
      <div className="p-8 space-y-8 max-w-7xl mx-auto w-full">
        {/* ── Page Header ──────────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold font-headline tracking-tight text-on-surface">Experiments</h1>
            {user?.email && (
              <p className="text-sm text-on-surface-variant/40 mt-0.5">{user.email}</p>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => void logout()}
              className="text-sm text-on-surface-variant/60 hover:text-on-surface transition-colors active:scale-95"
            >
              Logout
            </button>
            <Link
              href="/runs/create"
              className="px-5 py-2.5 bg-primary-container text-white rounded-xl font-bold text-sm flex items-center gap-2 hover:opacity-90 transition-all active:scale-95"
            >
              <span className="material-symbols-outlined text-lg" aria-hidden="true">add</span>
              New Experiment
            </Link>
          </div>
        </div>

        {showAuthBanner && (
          <ErrorAlert
            title="Session check failed"
            message={authError ?? 'Unable to verify your session right now.'}
            onDismiss={() => setShowAuthBanner(false)}
          />
        )}

        {/* ── KPI Bar ────────────────────────────────────────── */}
        <RunKPIs runs={runs} totalRuns={totalRuns} />

        {/* ── Last Completed Run Hero ────────────────────────── */}
        {lastCompleted && (
          <Link
            href={`/runs/${lastCompleted.id}`}
            className="flex items-center gap-5 bg-surface-container-low rounded-xl px-5 py-4 border border-outline-variant/10 hover:border-primary/30 transition-colors group"
          >
            <span
              className="material-symbols-outlined text-tertiary text-2xl"
              style={{ fontVariationSettings: "'FILL' 1" }}
              aria-hidden="true"
            >
              task_alt
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] uppercase tracking-widest text-on-surface-variant/50 font-bold mb-0.5">
                Last Completed Run
              </p>
              <p className="text-sm font-mono font-bold text-on-surface truncate">
                {lastCompleted.id.slice(0, 12)}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[10px] uppercase tracking-widest text-on-surface-variant/50 font-bold mb-0.5">
                {lastCompleted.metric.replace(/_/g, ' ')}
              </p>
              <p className="text-lg font-bold font-headline text-tertiary">
                {lastCompleted.bestScore != null ? lastCompleted.bestScore.toFixed(4) : '--'}
              </p>
            </div>
            <span
              className="material-symbols-outlined text-on-surface-variant/40 group-hover:text-primary transition-colors"
              aria-hidden="true"
            >
              chevron_right
            </span>
          </Link>
        )}

        {error ? (
          <ErrorAlert
            title="Failed to load runs"
            message={error}
            onRetry={() => {
              setIsLoading(true);
              void fetchRuns();
            }}
          />
        ) : (
          <>
            {/* ── Tab Filter + Search ────────────────────────────── */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center p-1 bg-surface-container-low rounded-xl w-fit" role="tablist" aria-label="Filter runs">
                {TAB_CONFIG.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab.key}
                    aria-controls="runs-panel"
                    onClick={() => setActiveTab(tab.key)}
                    className={`px-5 py-2 rounded-xl text-sm font-medium transition-all active:scale-95 ${
                      activeTab === tab.key
                        ? 'bg-surface-container-high text-primary font-semibold'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {tab.label}
                    <span className={`ml-1.5 text-xs ${
                      activeTab === tab.key ? 'text-primary/60' : 'text-on-surface-variant/40'
                    }`}>
                      {tabCounts[tab.key]}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant/40 text-xl" aria-hidden="true">search</span>
                  <input
                    type="search"
                    placeholder="Filter by ID or Dataset…"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    aria-label="Search runs"
                    className="pl-10 pr-4 py-2.5 bg-surface-container-low border-0 rounded-xl text-sm w-full md:w-64 focus:ring-1 focus:ring-primary-container outline-none text-on-surface placeholder:text-on-surface-variant/30"
                  />
                </div>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  aria-label="Sort runs"
                  className="px-4 py-2.5 bg-surface-container-low border-0 rounded-xl text-sm text-on-surface-variant focus:ring-1 focus:ring-primary-container outline-none"
                >
                  <option value="created">Date ↓</option>
                  <option value="updated">Updated ↓</option>
                  <option value="score" disabled={!scoreSortComparable}>
                    Score {scoreSortComparable ? '↓' : '(single metric only)'}
                  </option>
                </select>
              </div>
            </div>

            {!scoreSortComparable && (
              <p className="text-xs text-on-surface-variant/50">
                Score sorting is disabled while the current run list mixes incomparable metrics.
              </p>
            )}

            {/* ── Runs Panel ─────────────────────────────────────── */}
            <div id="runs-panel" role="tabpanel" aria-label={`${TAB_CONFIG.find((t) => t.key === activeTab)?.label ?? activeTab} runs`}>
              {filteredRuns.length === 0 ? (
                <EmptyState hasRuns={runs.length > 0} hasFilter={activeTab !== 'ALL' || searchQuery !== ''} onClear={() => { setActiveTab('ALL'); setSearchQuery(''); }} />
              ) : (
                <div className="bg-surface-container-low rounded-xl overflow-hidden">

                  {/* ── Mobile: stacked cards (< sm) ──────────────── */}
                  <div className="sm:hidden space-y-1 p-2">
                    {filteredRuns.map((run) => {
                      const isRunning = run.status === 'RUNNING';
                      const isActive = isRunning || run.status === 'QUEUED' || run.status === 'CREATED';
                      return (
                        <div
                          key={run.id}
                          className={`p-4 rounded-xl transition-colors ${
                            isActive ? 'bg-primary-container/10' : 'bg-surface-container hover:bg-surface-container-high/50'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              {isRunning && (
                                <span aria-hidden="true" className="w-2 h-2 rounded-full bg-primary animate-pulse flex-shrink-0" />
                              )}
                              {(run.status === 'QUEUED' || run.status === 'CREATED') && (
                                <span aria-hidden="true" className="w-2 h-2 rounded-full bg-secondary flex-shrink-0" />
                              )}
                              <code className={`text-xs font-mono px-2 py-0.5 rounded-xl ${
                                isActive ? 'text-primary font-bold' : 'text-on-surface-variant'
                              }`}>
                                {run.id.substring(0, 8)}
                              </code>
                            </div>
                            <StatusBadge status={run.status} />
                          </div>
                          <p className="text-sm text-on-surface font-medium truncate mb-1">{run.trainDatasetName ?? run.trainDatasetId.substring(0, 8)}</p>
                          <div className="flex items-center justify-between text-xs text-on-surface-variant/40">
                            <span>
                              {run.bestScore != null ? (
                                <span className="font-mono font-bold text-tertiary">{run.bestScore.toFixed(4)}</span>
                              ) : '—'}
                            </span>
                            <span>{new Date(run.createdAt).toLocaleDateString()}</span>
                          </div>
                          <div className="flex items-center gap-3 mt-3">
                            <Link
                              href={`/runs/${run.id}`}
                              className="text-primary hover:text-primary/80 text-sm font-medium transition-colors"
                            >
                              View →
                            </Link>
                            {['COMPLETED', 'FAILED', 'CANCELLED'].includes(run.status) && (
                              <button
                                onClick={() => { setDeletingRunId(run.id); setShowDeleteDialog(true); }}
                                className="text-error/50 hover:text-error text-sm font-medium active:scale-95 transition-colors"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* ── Desktop: full table (≥ sm) ────────────────── */}
                  <div className="hidden sm:block overflow-x-auto">
                    <table className="w-full text-left border-collapse" aria-label="Runs list">
                      <thead>
                        <tr className="bg-surface-container-high/30">
                          <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-on-surface-variant/40">Run ID</th>
                          <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-on-surface-variant/40">Dataset</th>
                          <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-on-surface-variant/40">Status</th>
                          <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-on-surface-variant/40">Best Score</th>
                          <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-on-surface-variant/40">Created</th>
                          <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-on-surface-variant/40 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.03]">
                        {filteredRuns.map((run) => {
                          const isRunning = run.status === 'RUNNING';
                          const isActive = isRunning || run.status === 'QUEUED' || run.status === 'CREATED';
                          return (
                            <tr
                              key={run.id}
                              className={`group hover:bg-surface-bright/20 transition-colors ${
                                isActive ? 'bg-primary-container/10' : ''
                              }`}
                            >
                              <td className="px-6 py-5">
                                <div className="flex items-center gap-3">
                                  {isRunning && (
                                    <span aria-hidden="true" className="w-2 h-2 rounded-full bg-primary animate-pulse flex-shrink-0" />
                                  )}
                                  {(run.status === 'QUEUED' || run.status === 'CREATED') && (
                                    <span aria-hidden="true" className="w-2 h-2 rounded-full bg-secondary flex-shrink-0" />
                                  )}
                                  <span className={`font-mono text-sm ${isActive ? 'text-primary font-bold' : 'text-on-surface-variant'}`}>
                                    {run.id.substring(0, 8)}
                                  </span>
                                </div>
                              </td>
                              <td className="px-6 py-5 text-on-surface font-medium text-sm">
                                <span className="truncate max-w-[180px] block">{run.trainDatasetName ?? run.trainDatasetId.substring(0, 8)}</span>
                              </td>
                              <td className="px-6 py-5">
                                <StatusBadge status={run.status} />
                              </td>
                              <td className={`px-6 py-5 font-mono text-sm ${
                                run.bestScore != null && run.status === 'COMPLETED' ? 'text-tertiary font-bold' : 'text-on-surface-variant/40'
                              }`}>
                                {run.bestScore !== null && run.bestScore !== undefined
                                  ? run.bestScore.toFixed(4)
                                  : '—'}
                              </td>
                              <td className="px-6 py-5 text-on-surface-variant/40 text-sm">
                                {new Date(run.createdAt).toLocaleDateString()}{' '}
                                {new Date(run.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </td>
                              <td className="px-6 py-5 text-right">
                                <div className="flex items-center justify-end gap-1">
                                  <Link
                                    href={`/runs/${run.id}`}
                                    className="p-2 text-on-surface-variant/40 hover:text-primary hover:bg-primary/10 rounded-xl transition-colors"
                                    aria-label={`View run ${run.id.substring(0, 8)}`}
                                  >
                                    <span className="material-symbols-outlined" aria-hidden="true">visibility</span>
                                  </Link>
                                  {['COMPLETED', 'FAILED', 'CANCELLED'].includes(run.status) && (
                                    <button
                                      onClick={() => { setDeletingRunId(run.id); setShowDeleteDialog(true); }}
                                      className="p-2 text-error/30 hover:text-error hover:bg-error/10 rounded-xl transition-colors active:scale-95"
                                      aria-label={`Delete run ${run.id.substring(0, 8)}`}
                                    >
                                      <span className="material-symbols-outlined" aria-hidden="true">delete</span>
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Table footer */}
                  <div className="px-6 py-4 flex items-center justify-between border-t border-white/5">
                    <p className="text-xs text-on-surface-variant/40">
                      Showing {filteredRuns.length} of {totalRuns ?? runs.length} results
                    </p>
                    {hasMore && activeTab === 'ALL' && !searchQuery && (
                      <button
                        onClick={() => void loadMoreRuns()}
                        disabled={isLoadingMore}
                        className="px-4 py-2 bg-surface-container-high text-on-surface-variant text-sm font-medium rounded-xl hover:text-on-surface transition-colors disabled:opacity-40 active:scale-95"
                      >
                        {isLoadingMore ? 'Loading…' : 'Load more'}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <ConfirmDialog
        isOpen={showDeleteDialog}
        title="Delete Run"
        message={`Delete run #${deletingRun?.id.substring(0, 8) ?? '…'}? This action cannot be undone.`}
        confirmText="Delete"
        isDangerous
        isLoading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => { setShowDeleteDialog(false); setDeletingRunId(null); }}
      />
    </div>
  );
}

// ── Empty states ──────────────────────────────────────────────────────────────

function EmptyState({
  hasRuns,
  hasFilter,
  onClear,
}: {
  hasRuns: boolean;
  hasFilter: boolean;
  onClear: () => void;
}) {
  if (!hasRuns) {
    return (
      <div className="bg-surface-container-low rounded-xl overflow-hidden">
        {/* Hero */}
        <div className="px-8 pt-12 pb-8 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary-container/20 mb-5">
            <span className="material-symbols-outlined text-3xl text-primary" aria-hidden="true">rocket_launch</span>
          </div>
          <h2 className="text-xl font-bold font-headline text-on-surface mb-2">Launch your first experiment</h2>
          <p className="text-on-surface-variant/60 text-sm max-w-sm mx-auto">
            ARAMIS benchmarks your models automatically — upload a CSV and get your best result in minutes.
          </p>
        </div>

        {/* 3-step guide */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-white/[0.03]">
          {[
            { icon: 'upload_file', title: 'Upload your CSV', desc: 'Train dataset required — test set optional.' },
            { icon: 'tune', title: 'Configure the run', desc: 'Pick target column, metric, and model families.' },
            { icon: 'leaderboard', title: 'Get your best model', desc: 'ARAMIS benchmarks all families and surfaces the winner.' },
          ].map((step, i) => (
            <div key={i} className="px-6 py-5 flex items-start gap-3 bg-surface-container-low">
              <div className="flex-shrink-0 w-9 h-9 rounded-xl bg-primary-container/20 text-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-lg" aria-hidden="true">{step.icon}</span>
              </div>
              <div>
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span className="text-xs font-semibold text-primary uppercase tracking-wide">Step {i + 1}</span>
                </div>
                <p className="text-sm font-semibold text-on-surface">{step.title}</p>
                <p className="text-xs text-on-surface-variant/40 mt-0.5">{step.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* CTA */}
        <div className="px-8 py-6 bg-surface-container/50 text-center border-t border-white/[0.03]">
          <Link
            href="/runs/create"
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-primary-container text-white rounded-xl font-bold text-sm hover:opacity-90 transition-all active:scale-95"
          >
            <span className="material-symbols-outlined text-lg" aria-hidden="true">add</span>
            Create your first run
          </Link>
        </div>
      </div>
    );
  }

  if (hasFilter) {
    return (
      <div className="bg-surface-container-low rounded-xl p-10 text-center">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-surface-container-high mb-4">
          <span className="material-symbols-outlined text-on-surface-variant/40" aria-hidden="true">search_off</span>
        </div>
        <p className="text-on-surface font-medium mb-1">No runs match this filter</p>
        <p className="text-on-surface-variant/40 text-sm mb-4">Try adjusting the tab or search query.</p>
        <button
          onClick={onClear}
          className="text-primary hover:text-primary/80 text-sm font-medium active:scale-95 transition-colors"
        >
          Clear filters
        </button>
      </div>
    );
  }

  return null;
}

