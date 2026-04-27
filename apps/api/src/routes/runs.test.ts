/**
 * Unit tests: Run Routes
 * Tests validation and response format only (database mocked)
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { RunStatus } from '@aramis/shared';

// Mock the services
vi.mock('../services/run-service', () => ({
  createRun: vi.fn(),
  getRun: vi.fn(),
  listRuns: vi.fn(),
  listAllRuns: vi.fn(),
  updateRunStatus: vi.fn(),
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

vi.mock('@aramis/config', () => ({
  getApiEnv: vi.fn(() => ({ WORKER_API_TOKEN: 'test-token' })),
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
import { createRun, getRun, listRuns, listAllRuns, updateRunStatus } from '../services/run-service';
import { enqueueRun } from '../services/queue-service';
import { createRunStep, updateStepStatus, logRunEvent } from '../services/run-step-service';
import { getArtifacts, getArtifactsByType, registerArtifact } from '../services/results-service';
import { getSessionUser } from '../services/auth-service';
import { db } from '../db/client';
import { readCsvHeaderFromStorage } from '../services/dataset-schema-service';
import { getApiEnv } from '@aramis/config';

describe('Run Routes', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(getApiEnv).mockReturnValue({ WORKER_API_TOKEN: 'test-token' } as any);
  });

  describe('GET /', () => {
    it('rejects unauthenticated access to the runs list', async () => {
      const res = await runsRouter.request('/', {
        method: 'GET',
      });

      expect(res.status).toBe(401);
      const data = await res.json() as any;
      expect(data.error.code).toBe('NO_SESSION');
    });

    it('lists runs when the session is valid', async () => {
      (getSessionUser as any).mockResolvedValueOnce({
        id: 'user-123',
        email: 'user@example.com',
        role: 'admin',
      });
      (listAllRuns as any).mockResolvedValueOnce({
        runs: [
          {
            id: 'run-123',
            projectId: 'proj-123',
            trainDatasetId: '550e8400-e29b-41d4-a716-446655440000',
            testDatasetId: null,
            targetColumn: 'churn',
            taskType: 'classification',
            metric: 'auc',
            cvStrategy: 'automatic',
            modelFamilies: ['aramis_standard'],
            status: 'CREATED',
            best_score: null,
            createdAt: new Date('2026-04-08T10:00:00Z'),
            updatedAt: new Date('2026-04-08T10:00:00Z'),
          },
        ],
        total: 1,
      });

      const res = await runsRouter.request('/', {
        method: 'GET',
        headers: {
          Cookie: 'session=valid-token',
        },
      });

      expect(res.status).toBe(200);
      const data = await res.json() as any;
      expect(Array.isArray(data.runs)).toBe(true);
      expect(data.runs).toHaveLength(1);
      expect(data.runs[0].id).toBe('run-123');
      expect(data.total).toBe(1);
      expect(getSessionUser).toHaveBeenCalledWith('valid-token');
    });
  });

  describe('POST /create', () => {
    it('rejects a target column that is not present in the training dataset', async () => {
      (getSessionUser as any).mockResolvedValueOnce({
        id: 'user-123',
        email: 'user@example.com',
        role: 'admin',
      });
      (db.query as any)
        .mockResolvedValueOnce({
          rows: [{ id: '550e8400-e29b-41d4-a716-446655440000', storage_key: 'datasets/train.csv' }],
        })
        .mockResolvedValueOnce({
          rows: [{ id: 'proj-123' }],
        });
      (readCsvHeaderFromStorage as any).mockResolvedValueOnce(['actual_target', 'feature_a']);

      const res = await runsRouter.request('/', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          Cookie: 'session=valid-token',
        },
        body: JSON.stringify({
          projectId: 'default',
          trainDatasetId: '550e8400-e29b-41d4-a716-446655440000',
          targetColumn: 'missing_target',
          taskType: 'classification',
          metric: 'auc',
          cv_strategy: 'automatic',
          model_families: ['aramis_standard'],
        }),
      });

      expect(res.status).toBe(400);
      const data = await res.json() as any;
      expect(data.error.code).toBe('VALIDATION_ERROR');
      expect(data.error.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            field: 'target_column',
          }),
        ])
      );
    });

    it('accepts valid run creation request and enqueues it', async () => {
      const mockCreatedRun = {
        id: 'run-123',
        projectId: 'proj-123',
        trainDatasetId: '550e8400-e29b-41d4-a716-446655440000',
        testDatasetId: '550e8400-e29b-41d4-a716-446655440001',
        targetColumn: 'churn',
        idColumn: undefined,
        taskType: 'classification' as const,
        metric: 'auc',
        cvStrategy: 'automatic',
        modelFamilies: ['aramis_standard'],
        status: RunStatus.CREATED,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const mockQueuedRun = {
        ...mockCreatedRun,
        status: RunStatus.QUEUED,
      };

      (createRun as any).mockResolvedValueOnce(mockCreatedRun);
      (updateRunStatus as any).mockResolvedValueOnce(mockQueuedRun);
      (enqueueRun as any).mockResolvedValueOnce({ id: 'job-123' });
      (getSessionUser as any).mockResolvedValueOnce({
        id: 'user-123',
        email: 'user@example.com',
        role: 'admin',
      });
      (db.query as any)
        .mockResolvedValueOnce({
          rows: [{ id: '550e8400-e29b-41d4-a716-446655440000', storage_key: 'datasets/train.csv' }],
        })
        .mockResolvedValueOnce({
          rows: [{ id: '550e8400-e29b-41d4-a716-446655440001' }],
        })
        .mockResolvedValueOnce({
          rows: [{ id: 'proj-123' }],
        });
      (readCsvHeaderFromStorage as any).mockResolvedValueOnce(['churn', 'feature_a']);

      const res = await runsRouter.request('/', {
        method: 'POST',
        body: JSON.stringify({
          projectId: 'default',
          trainDatasetId: '550e8400-e29b-41d4-a716-446655440000',
          testDatasetId: '550e8400-e29b-41d4-a716-446655440001',
          targetColumn: 'churn',
          taskType: 'classification',
          metric: 'auc',
          cv_strategy: 'automatic',
          model_families: ['aramis_standard'],
        }),
        headers: {
          'content-type': 'application/json',
          Cookie: 'session=valid-token',
        },
      });

      expect(res.status).toBe(201);
      const data = await res.json() as any;
      expect(data.id).toBe('run-123');
      expect(data.status).toBe('QUEUED');
      expect(updateRunStatus).toHaveBeenCalledWith('run-123', RunStatus.QUEUED);
      expect(enqueueRun).toHaveBeenCalledWith('run-123');
    });

    it('validates all required fields', async () => {
      (getSessionUser as any).mockResolvedValueOnce({
        id: 'user-123',
        email: 'user@example.com',
        role: 'admin',
      });

      const res = await runsRouter.request('/', {
        method: 'POST',
        body: JSON.stringify({
          // all fields missing
        }),
        headers: {
          'content-type': 'application/json',
          Cookie: 'session=valid-token',
        },
      });

      expect(res.status).toBe(400);
      const data = await res.json() as any;
      expect(data.error).toBeDefined();
      expect(data.error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects invalid UUID for train_dataset_id', async () => {
      (getSessionUser as any).mockResolvedValueOnce({
        id: 'user-123',
        email: 'user@example.com',
        role: 'admin',
      });

      const res = await runsRouter.request('/', {
        method: 'POST',
        body: JSON.stringify({
          trainDatasetId: 'not-a-uuid',
          testDatasetId: '550e8400-e29b-41d4-a716-446655440001',
          targetColumn: 'churn',
          taskType: 'classification',
          metric: 'auc',
          cv_strategy: 'automatic',
          model_families: ['aramis_standard'],
        }),
        headers: {
          'content-type': 'application/json',
          Cookie: 'session=valid-token',
        },
      });

      expect(res.status).toBe(400);
      const data = await res.json() as any;
      expect(data.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('GET /:projectId', () => {
    it('lists runs for a project', async () => {
      const mockRuns = [
        {
          id: 'run-1',
          projectId: 'proj-123',
          trainDatasetId: '550e8400-e29b-41d4-a716-446655440000',
          testDatasetId: '550e8400-e29b-41d4-a716-446655440001',
          targetColumn: 'churn',
          idColumn: undefined,
          taskType: 'classification' as const,
          metric: 'auc',
          cvStrategy: 'automatic',
          modelFamilies: ['aramis_standard'],
          status: RunStatus.CREATED,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      (getSessionUser as any).mockResolvedValueOnce({ id: 'user-123', email: 'user@example.com', role: 'admin' });
      (listRuns as any).mockResolvedValueOnce(mockRuns);

      const res = await runsRouter.request('/proj-123', {
        method: 'GET',
        headers: { Cookie: 'session=valid-token' },
      });

      expect(res.status).toBe(200);
      const data = await res.json() as any;
      expect(Array.isArray(data.runs)).toBe(true);
      expect(data.runs.length).toBe(1);
    });

    it('returns empty list when no runs exist', async () => {
      (getSessionUser as any).mockResolvedValueOnce({ id: 'user-123', email: 'user@example.com', role: 'admin' });
      (listRuns as any).mockResolvedValueOnce([]);

      const res = await runsRouter.request('/proj-empty', {
        method: 'GET',
        headers: { Cookie: 'session=valid-token' },
      });

      expect(res.status).toBe(200);
      const data = await res.json() as any;
      expect(data.runs).toEqual([]);
    });
  });

  describe('GET /detail/:id', () => {
    it('returns run details by ID', async () => {
      const now = new Date().toISOString();
      (db.query as any).mockResolvedValueOnce({
        rows: [{
          id: 'run-123',
          project_id: 'proj-123',
          train_dataset_id: '550e8400-e29b-41d4-a716-446655440000',
          test_dataset_id: '550e8400-e29b-41d4-a716-446655440001',
          target_column: 'churn',
          id_column: null,
          task_type: 'classification',
          metric: 'auc',
          cv_strategy: 'automatic',
          model_families: ['aramis_standard'],
          status: 'CREATED',
          best_score: null,
          progress_percent: null,
          current_phase: null,
          eta_total_seconds: null,
          eta_remaining_seconds: null,
          eta_confidence: null,
          error_code: null,
          error_message: null,
          config_snapshot_json: {},
          created_at: now,
          updated_at: now,
        }],
      });

      const res = await runsRouter.request('/detail/run-123', {
        method: 'GET',
        headers: { 'x-aramis-worker-token': 'test-token' },
      });

      expect(res.status).toBe(200);
      const data = await res.json() as any;
      expect(data.id).toBe('run-123');
      expect(data.status).toBe('CREATED');
    });

    it('returns 404 for non-existent run', async () => {
      (db.query as any).mockResolvedValueOnce({ rows: [] });

      const res = await runsRouter.request('/detail/run-nonexistent', {
        method: 'GET',
        headers: { 'x-aramis-worker-token': 'test-token' },
      });

      expect(res.status).toBe(404);
      const data = await res.json() as any;
      expect(data.error).toBeDefined();
      expect(data.error.code).toBe('RUN_NOT_FOUND');
    });
  });

  describe('POST /:id/events', () => {
    it('logs a run event', async () => {
      const mockEvent = {
        id: 'event-123',
        run_id: 'run-123',
        event_type: 'execution_started',
        message: 'Execution started',
        created_at: new Date(),
      };

      (logRunEvent as any).mockResolvedValueOnce(mockEvent);

      const res = await runsRouter.request('/run-123/events', {
        method: 'POST',
        body: JSON.stringify({
          event_type: 'execution_started',
          message: 'Execution started',
        }),
        headers: {
          'content-type': 'application/json',
          'x-aramis-worker-token': 'test-token',
        },
      });

      expect(res.status).toBe(201);
      const data = await res.json() as any;
      expect(data.id).toBe('event-123');
      expect(data.event_type).toBe('execution_started');
      expect(logRunEvent).toHaveBeenCalledWith('run-123', 'execution_started', 'Execution started');
    });

    it('validates event_type and message are present', async () => {
      const res = await runsRouter.request('/run-123/events', {
        method: 'POST',
        body: JSON.stringify({
          // missing fields
        }),
        headers: {
          'content-type': 'application/json',
          'x-aramis-worker-token': 'test-token',
        },
      });

      expect(res.status).toBe(400);
      const data = await res.json() as any;
      expect(data.error).toBeDefined();
      expect(data.error.code).toBe('INVALID_EVENT');
    });
  });

  describe('POST /:id/steps', () => {
    it('creates a run step', async () => {
      const mockStep = {
        id: 'step-123',
        run_id: 'run-123',
        phase_code: 'data_loading',
        status: 'pending' as const,
        created_at: new Date(),
        started_at: null,
        finished_at: null,
        duration_ms: null,
      };

      (createRunStep as any).mockResolvedValueOnce(mockStep);

      const res = await runsRouter.request('/run-123/steps', {
        method: 'POST',
        body: JSON.stringify({
          phase_code: 'data_loading',
        }),
        headers: {
          'content-type': 'application/json',
          'x-aramis-worker-token': 'test-token',
        },
      });

      expect(res.status).toBe(201);
      const data = await res.json() as any;
      expect(data.id).toBe('step-123');
      expect(data.status).toBe('pending');
      expect(createRunStep).toHaveBeenCalledWith('run-123', 'data_loading');
    });

    it('validates phase_code is present', async () => {
      const res = await runsRouter.request('/run-123/steps', {
        method: 'POST',
        body: JSON.stringify({}),
        headers: {
          'content-type': 'application/json',
          'x-aramis-worker-token': 'test-token',
        },
      });

      expect(res.status).toBe(400);
      const data = await res.json() as any;
      expect(data.error.code).toBe('INVALID_STEP');
    });
  });

  describe('PATCH /:id/steps/:stepId', () => {
    it('updates run step status', async () => {
      const mockStep = {
        id: 'step-123',
        run_id: 'run-123',
        phase_code: 'data_loading',
        status: 'running' as const,
        created_at: new Date(),
        started_at: new Date(),
        finished_at: null,
        duration_ms: null,
      };

      (updateStepStatus as any).mockResolvedValueOnce(mockStep);

      const res = await runsRouter.request('/run-123/steps/step-123', {
        method: 'PATCH',
        body: JSON.stringify({
          status: 'running',
        }),
        headers: {
          'content-type': 'application/json',
          'x-aramis-worker-token': 'test-token',
        },
      });

      expect(res.status).toBe(200);
      const data = await res.json() as any;
      expect(data.status).toBe('running');
      expect(updateStepStatus).toHaveBeenCalledWith('step-123', 'running');
    });

    it('validates status is valid', async () => {
      const res = await runsRouter.request('/run-123/steps/step-123', {
        method: 'PATCH',
        body: JSON.stringify({
          status: 'invalid_status',
        }),
        headers: {
          'content-type': 'application/json',
          'x-aramis-worker-token': 'test-token',
        },
      });

      expect(res.status).toBe(400);
      const data = await res.json() as any;
      expect(data.error.code).toBe('INVALID_STATUS');
    });
  });

  describe('GET /:id/results', () => {
    it('retrieves run results with artifacts', async () => {
      const mockRun = {
        id: 'run-123',
        projectId: 'proj-123',
        trainDatasetId: '550e8400-e29b-41d4-a716-446655440000',
        testDatasetId: '550e8400-e29b-41d4-a716-446655440001',
        targetColumn: 'churn',
        taskType: 'classification' as const,
        metric: 'auc',
        cvStrategy: 'automatic',
        modelFamilies: ['aramis_standard'],
        status: RunStatus.COMPLETED,
        best_score: 0.95,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const mockArtifacts = [
        {
          id: 'art-1',
          run_id: 'run-123',
          artefact_type: 'report',
          storage_key: 's3://bucket/run-123/report.html',
          content_type: 'text/html',
          size_bytes: 50000,
          created_at: new Date(),
          source_phase: 'phase3',
        },
      ];

      (getSessionUser as any).mockResolvedValueOnce({ id: 'user-123', email: 'user@example.com', role: 'admin' });
      (getRun as any).mockResolvedValueOnce(mockRun);
      (getArtifacts as any).mockResolvedValueOnce(mockArtifacts);

      const res = await runsRouter.request('/run-123/results', {
        method: 'GET',
        headers: { Cookie: 'session=valid-token' },
      });

      expect(res.status).toBe(200);
      const data = await res.json() as any;
      expect(data.id).toBe('run-123');
      expect(data.best_score).toBe(0.95);
      expect(data.artifacts.length).toBe(1);
      expect(data.artifacts[0].type).toBe('report');
      expect(data.artifacts[0].download_url).toBe('http://localhost/runs/run-123/artifacts/art-1/download');
    });

    it('returns 404 for non-existent run', async () => {
      (getSessionUser as any).mockResolvedValueOnce({ id: 'user-123', email: 'user@example.com', role: 'admin' });
      (getRun as any).mockResolvedValueOnce(null);

      const res = await runsRouter.request('/run-nonexistent/results', {
        method: 'GET',
        headers: { Cookie: 'session=valid-token' },
      });

      expect(res.status).toBe(404);
      const data = await res.json() as any;
      expect(data.error.code).toBe('RUN_NOT_FOUND');
    });

    it('preserves best_score when it is zero', async () => {
      const mockRun = {
        id: 'run-123',
        projectId: 'proj-123',
        trainDatasetId: '550e8400-e29b-41d4-a716-446655440000',
        testDatasetId: '550e8400-e29b-41d4-a716-446655440001',
        targetColumn: 'churn',
        taskType: 'classification' as const,
        metric: 'auc',
        cvStrategy: 'automatic',
        modelFamilies: ['aramis_standard'],
        status: RunStatus.COMPLETED,
        best_score: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (getSessionUser as any).mockResolvedValueOnce({ id: 'user-123', email: 'user@example.com', role: 'admin' });
      (getRun as any).mockResolvedValueOnce(mockRun);
      (getArtifacts as any).mockResolvedValueOnce([]);

      const res = await runsRouter.request('/run-123/results', {
        method: 'GET',
        headers: { Cookie: 'session=valid-token' },
      });

      expect(res.status).toBe(200);
      const data = await res.json() as any;
      expect(data.best_score).toBe(0);
    });
  });

  describe('GET /:id/artifacts/:type', () => {
    it('retrieves artifacts of specific type', async () => {
      const mockRun = {
        id: 'run-123',
        projectId: 'proj-123',
        trainDatasetId: '550e8400-e29b-41d4-a716-446655440000',
        testDatasetId: '550e8400-e29b-41d4-a716-446655440001',
        targetColumn: 'churn',
        taskType: 'classification' as const,
        metric: 'auc',
        cvStrategy: 'automatic',
        modelFamilies: ['aramis_standard'],
        status: RunStatus.COMPLETED,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const mockArtifacts = [
        {
          id: 'art-1',
          run_id: 'run-123',
          artefact_type: 'log',
          storage_key: 's3://bucket/run-123/log.txt',
          content_type: 'text/plain',
          size_bytes: 10000,
          created_at: new Date(),
        },
      ];

      (getSessionUser as any).mockResolvedValueOnce({ id: 'user-123', email: 'user@example.com', role: 'admin' });
      (getRun as any).mockResolvedValueOnce(mockRun);
      (getArtifactsByType as any).mockResolvedValueOnce(mockArtifacts);

      const res = await runsRouter.request('/run-123/artifacts/log', {
        method: 'GET',
        headers: { Cookie: 'session=valid-token' },
      });

      expect(res.status).toBe(200);
      const data = await res.json() as any;
      expect(data.type).toBe('log');
      expect(data.artifacts.length).toBe(1);
      expect((getArtifactsByType as any)).toHaveBeenCalledWith('run-123', 'log');
    });
  });

  describe('POST /:id/artifacts - Register artifact', () => {
    it('registers an artifact', async () => {
      const mockArtifact = {
        id: 'art-123',
        run_id: 'run-123',
        artefact_type: 'report',
        storage_key: 's3://bucket/run-123/report.html',
        content_type: 'text/html',
        size_bytes: 50000,
        created_at: new Date(),
        source_phase: 'phase3',
      };

      (registerArtifact as any).mockResolvedValueOnce(mockArtifact);

      const res = await runsRouter.request('/run-123/artifacts', {
        method: 'POST',
        body: JSON.stringify({
          artifact_type: 'report',
          storage_key: 's3://bucket/run-123/report.html',
          content_type: 'text/html',
          size_bytes: 50000,
          source_phase: 'phase3',
        }),
        headers: {
          'content-type': 'application/json',
          'x-aramis-worker-token': 'test-token',
        },
      });

      expect(res.status).toBe(201);
      const data = await res.json() as any;
      expect(data.id).toBe('art-123');
      expect(data.artifact_type).toBe('report');
      expect((registerArtifact as any)).toHaveBeenCalled();
    });

    it('validates required fields', async () => {
      const res = await runsRouter.request('/run-123/artifacts', {
        method: 'POST',
        body: JSON.stringify({
          artifact_type: 'report',
          // missing other fields
        }),
        headers: {
          'content-type': 'application/json',
          'x-aramis-worker-token': 'test-token',
        },
      });

      expect(res.status).toBe(400);
      const data = await res.json() as any;
      expect(data.error.code).toBe('INVALID_ARTIFACT');
    });
  });
});
