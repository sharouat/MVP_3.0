'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { api, type ChampionViewDto } from '@/lib/api/client';
import { canAccessProtectedRoute } from '@/lib/auth-state';
import { DeepDiveView } from '@/components/deep-dive/DeepDiveView';
import { ErrorAlert } from '@/components/ErrorAlert';
import { SkeletonBlock } from '@/components/SkeletonCard';

export default function ChampionPage() {
  const params = useParams<{ id: string }>();
  const runId = params.id;
  const { isLoading: isAuthLoading, isAuthenticated, authState } = useAuth();
  const [dto, setDto] = useState<ChampionViewDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await api.get<ChampionViewDto>(`/runs/${runId}/view/champion`);
      setDto(response);
    } catch (err: unknown) {
      setError((err as { message?: string })?.message ?? 'Failed to load champion view');
    } finally {
      setIsLoading(false);
    }
  }, [runId]);

  useEffect(() => {
    if (canAccessProtectedRoute(authState, isAuthenticated)) {
      void fetchData();
    }
  }, [authState, isAuthenticated, fetchData]);

  useEffect(() => {
    document.title = dto ? `${dto.title} · ARAMIS` : 'Champion · ARAMIS';
  }, [dto]);

  if (isAuthLoading || isLoading) {
    return (
      <div className="min-h-screen bg-surface-container-lowest">
        <div className="mx-auto max-w-7xl space-y-6 px-8 py-10">
          <SkeletonBlock className="h-24 w-full" />
          <div className="grid gap-6 md:grid-cols-3">
            <SkeletonBlock className="h-32" />
            <SkeletonBlock className="h-32" />
            <SkeletonBlock className="h-32" />
          </div>
          <SkeletonBlock className="h-[420px] w-full" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-container-lowest p-8">
        <div className="w-full max-w-md">
          <ErrorAlert title="Champion View Unavailable" message={error} onRetry={fetchData} />
        </div>
      </div>
    );
  }

  if (!dto) return null;

  return <DeepDiveView dto={dto} runId={runId} />;
}
