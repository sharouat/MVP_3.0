import { describe, expect, it } from 'vitest';
import { sortRuns } from './runs-list-utils';

describe('sortRuns', () => {
  it('treats zero as a valid score when sorting by best score', () => {
    const runs = [
      {
        best_score: null,
        metric: 'roc_auc',
        createdAt: '2026-04-08T10:00:00Z',
        updatedAt: '2026-04-08T10:00:00Z',
      },
      {
        best_score: 0,
        metric: 'roc_auc',
        createdAt: '2026-04-08T10:00:01Z',
        updatedAt: '2026-04-08T10:00:01Z',
      },
      {
        best_score: 0.42,
        metric: 'roc_auc',
        createdAt: '2026-04-08T10:00:02Z',
        updatedAt: '2026-04-08T10:00:02Z',
      },
    ];

    const sorted = sortRuns(runs, 'score');

    expect(sorted.map((run) => run.best_score)).toEqual([0.42, 0, null]);
  });

  it('sorts minimization metrics in ascending order', () => {
    const runs = [
      {
        best_score: 0.45,
        metric: 'rmse',
        createdAt: '2026-04-08T10:00:00Z',
        updatedAt: '2026-04-08T10:00:00Z',
      },
      {
        best_score: 0.12,
        metric: 'rmse',
        createdAt: '2026-04-08T10:00:01Z',
        updatedAt: '2026-04-08T10:00:01Z',
      },
    ];

    const sorted = sortRuns(runs, 'score');

    expect(sorted.map((run) => run.best_score)).toEqual([0.12, 0.45]);
  });

  it('falls back to updated time when metrics are mixed', () => {
    const runs = [
      {
        best_score: 0.99,
        metric: 'roc_auc',
        createdAt: '2026-04-08T10:00:00Z',
        updatedAt: '2026-04-08T10:00:00Z',
      },
      {
        best_score: 0.12,
        metric: 'rmse',
        createdAt: '2026-04-08T10:00:01Z',
        updatedAt: '2026-04-08T10:05:00Z',
      },
    ];

    const sorted = sortRuns(runs, 'score');

    expect(sorted.map((run) => run.metric)).toEqual(['rmse', 'roc_auc']);
  });
});
