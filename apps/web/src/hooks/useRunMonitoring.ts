'use client';
// SURFACE [global hook] — useRunMonitoring | Criterion addressed: 1, 3
// Centralises run snapshot, SSE updates, phase polling, and results fetching (spec 7.3).
// Timers are suspended when document is hidden to reduce unnecessary load.

import { useEffect, useState, useCallback, useRef } from 'react';
import { api, mapRun } from '@/lib/api/client';
import type { Run, Results, Phase } from '@/lib/api/client';
import { useRunUpdates, type RunUpdate } from './useRunUpdates';

export interface UseRunMonitoringReturn {
  run: Run | null;
  phases: Phase[];
  results: Results | null;
  isLoading: boolean;
  error: string | null;
  resultsError: string | null;
  sseConnected: boolean;
  sseReconnecting: boolean;
  sseLastUpdateAt: Date | null;
  /** ETA remaining in seconds, decremented locally every second between SSE pushes. */
  etaRemainingSecondsLive: number | null;
  refetchSnapshot: () => Promise<void>;
  refetchResults: () => Promise<void>;
}

export function useRunMonitoring(runId: string): UseRunMonitoringReturn {
  const [run, setRun] = useState<Run | null>(null);
  const [phases, setPhases] = useState<Phase[]>([]);
  const [results, setResults] = useState<Results | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resultsError, setResultsError] = useState<string | null>(null);

  // ── Live ETA countdown ─────────────────────────────────────────────────────
  // Tracks seconds elapsed since the last SSE push so we can decrement ETA
  // without waiting for the next update. Spec §7.3: timer lives here, not in
  // individual display components.
  const [etaElapsed, setEtaElapsed] = useState(0);
  const etaBaseRef = useRef<{ value: number; at: number } | null>(null);

  const runRef = useRef(run);
  useEffect(() => { runRef.current = run; }, [run]);

  // ── Fetch helpers ──────────────────────────────────────────────────────────

  const refetchResults = useCallback(async () => {
    try {
      const data = await api.get<Results>(`/runs/${runId}/results`);
      setResults(data);
      setResultsError(null);
    } catch {
      setResultsError('Results temporarily unavailable.');
    }
  }, [runId]);

  const refetchSnapshot = useCallback(async () => {
    try {
      const raw = await api.get<Record<string, unknown>>(`/runs/detail/${runId}`);
      const mapped = mapRun(raw);
      setRun(mapped);
      setError(null);
      if (mapped.status === 'COMPLETED') {
        await refetchResults();
      }
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message;
      setError(msg ?? 'Failed to load run');
    } finally {
      setIsLoading(false);
    }
  }, [runId, refetchResults]);

  // ── Initial load ───────────────────────────────────────────────────────────
  useEffect(() => {
    void refetchSnapshot();
  }, [refetchSnapshot]);

  // ── Phase polling (1.5s while active, stopped otherwise) ──────────────────
  useEffect(() => {
    const isActive =
      run?.status === 'RUNNING' || run?.status === 'QUEUED' || run?.status === 'CREATED';
    if (!isActive) return;

    const fetchPhases = async () => {
      if (document.visibilityState === 'hidden') return;
      try {
        const data = await api.get<{ phases: Phase[] }>(`/runs/${runId}/phases`);
        setPhases(data.phases ?? []);
      } catch {
        // non-fatal — keep last known phases
      }
    };

    void fetchPhases();
    const interval = setInterval(fetchPhases, 1500);
    return () => clearInterval(interval);
  }, [runId, run?.status]);

  // ── ETA countdown tick (1s, only while RUNNING) ────────────────────────────
  useEffect(() => {
    if (run?.status !== 'RUNNING') {
      setEtaElapsed(0);
      return;
    }
    const id = setInterval(() => setEtaElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, [run?.status]);

  // ── SSE update handler ─────────────────────────────────────────────────────
  const handleUpdate = useCallback(async (update: RunUpdate) => {
    if (!update.run) return;

    // Reset ETA base whenever we receive a fresh eta_remaining_seconds from SSE
    if (typeof update.run.eta_remaining_seconds === 'number') {
      etaBaseRef.current = { value: update.run.eta_remaining_seconds, at: Date.now() };
      setEtaElapsed(0);
    }

    setRun((prev) => {
      if (!prev) return prev;
      return mapRun({
        ...(prev as unknown as Record<string, unknown>),
        ...update.run,
      });
    });

    if (update.run.status === 'COMPLETED') {
      await refetchResults();

      // NC-024 — Confetti celebration on COMPLETED (spec §3.6)
      // Triggered once via SSE, not on page reload. Respects prefers-reduced-motion.
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const confetti = (await import('canvas-confetti')).default;
        void confetti({
          particleCount: 120,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#3B82F6', '#10B981', '#F59E0B'],
        });
      }
    }
  }, [refetchResults]);

  const handleSseError = useCallback(async () => {
    // Resync from HTTP on SSE error (spec 11.6)
    try {
      const raw = await api.get<Record<string, unknown>>(`/runs/detail/${runId}`);
      const mapped = mapRun(raw);
      setRun(mapped);
    } catch {
      // keep existing state
    }
  }, [runId]);

  const {
    isConnected: sseConnected,
    isReconnecting: sseReconnecting,
    lastUpdateAt: sseLastUpdateAt,
  } = useRunUpdates(runId, {
    enabled: !!run && (run.status === 'RUNNING' || run.status === 'QUEUED' || run.status === 'CREATED'),
    onUpdate: handleUpdate,
    onError: handleSseError,
  });

  // ── Suspend timers when tab hidden ─────────────────────────────────────────
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        // Re-sync on tab focus
        void refetchSnapshot();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [refetchSnapshot]);

  // Compute live ETA: start from the SSE-provided base and subtract elapsed seconds
  const etaRemainingSecondsLive = (() => {
    if (run?.status !== 'RUNNING') return null;
    const base = etaBaseRef.current;
    if (base !== null) {
      return Math.max(0, base.value - etaElapsed);
    }
    // Fall back to the last SSE value before any base is set
    return run?.etaRemainingSeconds ?? null;
  })();

  return {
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
    refetchSnapshot,
    refetchResults,
  };
}
