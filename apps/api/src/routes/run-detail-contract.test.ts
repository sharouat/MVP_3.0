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
import { getSessionUser } from '../services/auth-service';
import { db } from '../db/client';

describe('run detail route contract', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (getSessionUser as any).mockResolvedValue({
      id: 'user-123',
      email: 'user@example.com',
      role: 'admin',
    });
  });

  it('returns failure diagnostics in the detail payload', async () => {
    (db.query as any).mockResolvedValueOnce({
      rows: [
        {
          id: 'run-123',
          project_id: 'project-123',
          train_dataset_id: 'dataset-123',
          test_dataset_id: null,
          target_column: 'target',
          id_column: null,
          task_type: 'regression',
          metric: 'rmse',
          cv_strategy: 'automatic',
          model_families: ['aramis_standard'],
          status: 'FAILED',
          best_score: null,
          progress_percent: 40,
          current_phase: 'PHASE2',
          eta_total_seconds: null,
          eta_remaining_seconds: null,
          eta_confidence: null,
          error_code: 'EXECUTION_FAILED',
          error_message: 'Worker exited before producing final metrics',
          config_snapshot_json: {},
          created_at: new Date('2026-04-24T08:00:00.000Z'),
          updated_at: new Date('2026-04-24T08:05:00.000Z'),
        },
      ],
    });

    const res = await runsRouter.request('/detail/run-123', {
      method: 'GET',
      headers: {
        Cookie: 'session=valid-token',
      },
    });

    expect(res.status).toBe(200);
    const data = (await res.json()) as any;
    expect(data.error_code).toBe('EXECUTION_FAILED');
    expect(data.error_message).toBe('Worker exited before producing final metrics');
  });
});
