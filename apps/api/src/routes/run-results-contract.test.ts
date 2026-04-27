import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../services/run-service', () => ({
  createRun: vi.fn(),
  getRun: vi.fn(),
  listRuns: vi.fn(),
  listAllRuns: vi.fn(),
  updateRunStatus: vi.fn(),
  cancelRun: vi.fn(),
  deleteRun: vi.fn(),
}));

vi.mock('../services/queue-service', () => ({
  enqueueRun: vi.fn(),
}));

vi.mock('../services/run-step-service', () => ({
  createRunStep: vi.fn(),
  updateStepStatus: vi.fn(),
  logRunEvent: vi.fn(),
}));

vi.mock('../services/results-service', () => ({
  getArtifacts: vi.fn(),
  getArtifactsByType: vi.fn(),
  registerArtifact: vi.fn(),
  storeMetrics: vi.fn(),
}));

vi.mock('../services/auth-service', () => ({
  getSessionUser: vi.fn(),
}));

vi.mock('../services/authz-service', () => ({
  assertRunAccess: vi.fn().mockResolvedValue(undefined),
  AccessDeniedError: class AccessDeniedError extends Error {
    readonly statusCode = 404;
    constructor(msg = 'Not found') { super(msg); this.name = 'AccessDeniedError'; }
  },
}));

vi.mock('../db/client', () => ({
  db: {
    query: vi.fn(),
  },
}));

vi.mock('../services/storage-service', () => ({
  getStorageBackend: vi.fn(() => ({
    getStream: vi.fn(),
  })),
}));

vi.mock('../services/dataset-schema-service', () => ({
  readCsvHeaderFromStorage: vi.fn(),
}));

vi.mock('../services/view-dto-service', () => ({
  buildAccuracyViewDto: vi.fn(),
  buildChampionViewDto: vi.fn(),
  buildPerformanceViewDto: vi.fn(),
}));

import runsRouter from './runs';
import { getRun } from '../services/run-service';
import { getSessionUser } from '../services/auth-service';
import { getArtifacts } from '../services/results-service';

describe('run results route contract', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (getSessionUser as any).mockResolvedValue({
      id: 'user-123',
      email: 'user@example.com',
      role: 'admin',
    });
  });

  it('returns absolute artifact download urls in the results payload', async () => {
    (getRun as any).mockResolvedValueOnce({
      id: 'run-123',
      status: 'COMPLETED',
      metric: 'roc_auc',
      taskType: 'classification',
      modelFamilies: ['aramis_standard'],
      createdAt: new Date('2026-04-24T08:00:00.000Z'),
      updatedAt: new Date('2026-04-24T08:05:00.000Z'),
      startedAt: new Date('2026-04-24T08:01:00.000Z'),
      trainDatasetId: 'dataset-123',
      testDatasetId: null,
      targetColumn: 'target',
      best_score: 0.91,
      baseline_score: 0.84,
      model_scores: null,
      model_stds: null,
      n_train: 100,
      n_test: 20,
      repro_seed: 42,
      top_features: null,
      holdout_score: null,
      phase2_confirmed_count: null,
      phase2_rejected_count: null,
      failed_candidates_count: null,
      diagnostics: null,
      candidatesEvaluated: 12,
    });
    (getArtifacts as any).mockResolvedValueOnce([
      {
        id: 'artifact-123',
        run_id: 'run-123',
        artefact_type: 'report',
        storage_key: '/tmp/run-123/final_report.html',
        content_type: 'text/html',
        size_bytes: 1024,
        created_at: new Date('2026-04-24T08:05:00.000Z'),
        source_phase: 'PHASE3_FINAL',
      },
    ]);

    const res = await runsRouter.request('/run-123/results', {
      method: 'GET',
      headers: {
        Cookie: 'session=valid-token',
      },
    });

    expect(res.status).toBe(200);
    const data = await res.json() as any;
    expect(data.artifacts).toHaveLength(1);
    expect(data.artifacts[0].download_url).toBe(
      'http://localhost/runs/run-123/artifacts/artifact-123/download'
    );
  });
});
