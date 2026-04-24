'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { api } from '@/lib/api/client';

export interface RunUpdate {
  // Backend sends: 'initial' (updates.ts), 'estimate' | 'progress' | 'status' (runs.ts)
  type: 'initial' | 'estimate' | 'progress' | 'status' | 'error';
  run?: {
    id: string;
    status?: string;
    best_score?: number | null;
    progress_percent?: number | null;
    current_phase?: string | null;
    error_code?: string | null;
    error_message?: string | null;
    errorCode?: string | null;
    errorMessage?: string | null;
    eta_remaining_seconds?: number | null;
    eta_total_seconds?: number | null;
    eta_confidence?: 'high' | 'medium' | 'low' | 'none' | null;
    createdAt?: string;
    updatedAt?: string;
  };
  error?: string;
}

interface UseRunUpdatesOptions {
  enabled?: boolean;
  onUpdate?: (update: RunUpdate) => void;
  onError?: (error: Error) => void;
}

export function useRunUpdates(
  runId: string,
  { enabled = true, onUpdate, onError }: UseRunUpdatesOptions = {}
) {
  const [isConnected, setIsConnected] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);  // v4: added
  const [lastUpdate, setLastUpdate] = useState<RunUpdate | null>(null);
  const [lastUpdateAt, setLastUpdateAt] = useState<Date | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [reconnectAttempt, setReconnectAttempt] = useState(0);

  // Keep callback refs stable so that non-memoized consumer callbacks don't
  // tear down and re-open the SSE connection on every parent render.
  const onUpdateRef = useRef(onUpdate);
  onUpdateRef.current = onUpdate;
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  const disconnect = useCallback(() => {
    setIsConnected(false);
    setIsReconnecting(false);
  }, []);

  useEffect(() => {
    if (!enabled || !runId) {
      disconnect();
      return;
    }

    const eventSource = new EventSource(`${api.baseUrl}/runs/${runId}/updates`, { withCredentials: true });
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let isClosed = false;

    const handleMessage = (event: MessageEvent) => {
      try {
        const data: RunUpdate = JSON.parse(event.data as string);
        setLastUpdate(data);
        setLastUpdateAt(new Date());
        onUpdateRef.current?.(data);
        setIsConnected(true);
        setIsReconnecting(false);
        setError(null);
        if (reconnectAttempt !== 0) setReconnectAttempt(0);
      } catch (err) {
        const parseError = err instanceof Error ? err : new Error('Failed to parse SSE message');
        setError(parseError);
        onErrorRef.current?.(parseError);
      }
    };

    const handleError = () => {
      if (isClosed) return;

      const sseError = new Error('SSE connection failed');
      setError(sseError);
      setIsConnected(false);
      setIsReconnecting(reconnectAttempt < 5);
      onErrorRef.current?.(sseError);
      eventSource.close();

      if (reconnectAttempt >= 5) {
        setIsReconnecting(false);
        return;
      }

      const retryDelayMs = Math.min(1000 * Math.pow(2, reconnectAttempt), 10_000);
      reconnectTimer = setTimeout(() => {
        setReconnectAttempt((n) => n + 1);
      }, retryDelayMs);
    };

    eventSource.addEventListener('message', handleMessage);
    eventSource.addEventListener('error', handleError);

    return () => {
      isClosed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      eventSource.removeEventListener('message', handleMessage);
      eventSource.removeEventListener('error', handleError);
      eventSource.close();
      disconnect();
    };
  // onUpdateRef / onErrorRef intentionally excluded: refs are always current,
  // adding the callbacks would reconnect SSE on every non-memoized render.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId, enabled, disconnect, reconnectAttempt]);

  return { isConnected, isReconnecting, lastUpdate, lastUpdateAt, error };
}
