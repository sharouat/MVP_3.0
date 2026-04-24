import { isLowerBetterMetric } from '@aramis/shared';

export interface SortableRun {
  best_score?: number | null;
  metric?: string;
  createdAt: string;
  updatedAt: string;
}

export type RunSortBy = 'created' | 'updated' | 'score';

export function sortRuns(runs: SortableRun[], sortBy: RunSortBy): SortableRun[] {
  return [...runs].sort((a, b) => {
    switch (sortBy) {
      case 'created':
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      case 'updated':
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      case 'score': {
        const aHasScore = a.best_score !== null && a.best_score !== undefined;
        const bHasScore = b.best_score !== null && b.best_score !== undefined;

        if (aHasScore && bHasScore) {
          const aMetric = a.metric?.toLowerCase() ?? null;
          const bMetric = b.metric?.toLowerCase() ?? null;

          if (!aMetric || !bMetric || aMetric !== bMetric) {
            return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
          }

          return isLowerBetterMetric(aMetric)
            ? (a.best_score as number) - (b.best_score as number)
            : (b.best_score as number) - (a.best_score as number);
        }
        if (aHasScore) {
          return -1;
        }
        if (bHasScore) {
          return 1;
        }
        return 0;
      }
      default:
        return 0;
    }
  });
}
