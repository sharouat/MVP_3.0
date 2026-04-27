'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { api, mapRun, type Run, type Results } from '@/lib/api/client';

export interface UseRunDataReturn {
  run: Run | null;
  results: Results | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export function useRunData(runId: string): UseRunDataReturn {
  const { isLoading: isAuthLoading, isAuthenticated } = useAuth();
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
        api.get<Results>(`/runs/${runId}/results`).catch(() => null),
      ]);
      setRun(mapRun(rawRun));
      setResults(res);
    } catch (err: unknown) {
      setError((err as { message?: string })?.message ?? 'Failed to load run data');
    } finally {
      setIsLoading(false);
    }
  }, [runId]);

  useEffect(() => {
    if (!isAuthLoading && isAuthenticated) fetchData();
  }, [isAuthLoading, isAuthenticated, fetchData]);

  return { run, results, isLoading, error, refetch: fetchData };
}
