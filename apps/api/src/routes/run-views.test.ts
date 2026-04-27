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

vi.mock('../services/view-dto-service', () => ({
  buildAccuracyViewDto: vi.fn(),
  buildChampionViewDto: vi.fn(),
  buildPerformanceViewDto: vi.fn(),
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

import runsRouter from './runs';
import { getRun } from '../services/run-service';
import { getSessionUser } from '../services/auth-service';
import {
  buildAccuracyViewDto,
  buildChampionViewDto,
  buildPerformanceViewDto,
} from '../services/view-dto-service';

describe('Run view routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (getSessionUser as any).mockResolvedValue({
      id: 'user-123',
      email: 'user@example.com',
      role: 'admin',
    });
  });

  it('returns the dedicated accuracy DTO', async () => {
    (getRun as any).mockResolvedValueOnce({
      id: 'run-123',
      taskType: 'classification',
      metric: 'roc_auc',
      status: 'COMPLETED',
    });
    (buildAccuracyViewDto as any).mockReturnValueOnce({
      page: 'accuracy',
      run_id: 'run-123',
      status: 'COMPLETED',
      title: 'Accuracy',
      subtitle: 'Dedicated view',
      metric: 'roc_auc',
      task_type: 'classification',
      summary_cards: [],
      blocks: [],
    });

    const res = await runsRouter.request('/run-123/view/accuracy', {
      method: 'GET',
      headers: {
        Cookie: 'session=valid-token',
      },
    });

    expect(res.status).toBe(200);
    const data = await res.json() as any;
    expect(data.page).toBe('accuracy');
    expect(buildAccuracyViewDto).toHaveBeenCalled();
  });

  it('returns the dedicated champion DTO', async () => {
    (getRun as any).mockResolvedValueOnce({
      id: 'run-123',
      taskType: 'classification',
      metric: 'roc_auc',
      status: 'COMPLETED',
    });
    (buildChampionViewDto as any).mockReturnValueOnce({
      page: 'champion',
      run_id: 'run-123',
      status: 'COMPLETED',
      title: 'Champion',
      subtitle: 'Dedicated view',
      metric: 'roc_auc',
      task_type: 'classification',
      summary_cards: [],
      blocks: [],
    });

    const res = await runsRouter.request('/run-123/view/champion', {
      method: 'GET',
      headers: {
        Cookie: 'session=valid-token',
      },
    });

    expect(res.status).toBe(200);
    const data = await res.json() as any;
    expect(data.page).toBe('champion');
    expect(buildChampionViewDto).toHaveBeenCalled();
  });

  it('returns the dedicated performance DTO', async () => {
    (getRun as any).mockResolvedValueOnce({
      id: 'run-123',
      taskType: 'classification',
      metric: 'roc_auc',
      status: 'COMPLETED',
    });
    (buildPerformanceViewDto as any).mockReturnValueOnce({
      page: 'performance',
      run_id: 'run-123',
      status: 'COMPLETED',
      title: 'Performance',
      subtitle: 'Dedicated view',
      metric: 'roc_auc',
      task_type: 'classification',
      summary_cards: [],
      blocks: [],
    });

    const res = await runsRouter.request('/run-123/view/performance', {
      method: 'GET',
      headers: {
        Cookie: 'session=valid-token',
      },
    });

    expect(res.status).toBe(200);
    const data = await res.json() as any;
    expect(data.page).toBe('performance');
    expect(buildPerformanceViewDto).toHaveBeenCalled();
  });
});
