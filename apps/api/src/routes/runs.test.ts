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
  updateRunStatus: vi.fn(),
}));

vi.mock('../services/queue-service', () => ({
  enqueueRun: vi.fn(),
}));

import runsRouter from './runs';
import { createRun, getRun, listRuns, updateRunStatus } from '../services/run-service';
import { enqueueRun } from '../services/queue-service';

describe('Run Routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('POST /create', () => {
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
        cvStrategy: 'stratified_kfold',
        modelFamilies: ['logistic_regression', 'xgboost'],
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

      const res = await runsRouter.request('/create', {
        method: 'POST',
        body: JSON.stringify({
          train_dataset_id: '550e8400-e29b-41d4-a716-446655440000',
          test_dataset_id: '550e8400-e29b-41d4-a716-446655440001',
          target_column: 'churn',
          task_type: 'classification',
          metric: 'auc',
          cv_strategy: 'stratified_kfold',
          model_families: ['logistic_regression', 'xgboost'],
        }),
        headers: {
          'content-type': 'application/json',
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
      const res = await runsRouter.request('/create', {
        method: 'POST',
        body: JSON.stringify({
          // all fields missing
        }),
        headers: {
          'content-type': 'application/json',
        },
      });

      expect(res.status).toBe(400);
      const data = await res.json() as any;
      expect(data.error).toBeDefined();
      expect(data.error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects invalid UUID for train_dataset_id', async () => {
      const res = await runsRouter.request('/create', {
        method: 'POST',
        body: JSON.stringify({
          train_dataset_id: 'not-a-uuid',
          test_dataset_id: '550e8400-e29b-41d4-a716-446655440001',
          target_column: 'churn',
          task_type: 'classification',
          metric: 'auc',
          cv_strategy: 'stratified_kfold',
          model_families: ['logistic_regression'],
        }),
        headers: {
          'content-type': 'application/json',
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
          cvStrategy: 'stratified_kfold',
          modelFamilies: ['logistic_regression'],
          status: RunStatus.CREATED,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      (listRuns as any).mockResolvedValueOnce(mockRuns);

      const res = await runsRouter.request('/proj-123', {
        method: 'GET',
      });

      expect(res.status).toBe(200);
      const data = await res.json() as any;
      expect(Array.isArray(data.runs)).toBe(true);
      expect(data.runs.length).toBe(1);
    });

    it('returns empty list when no runs exist', async () => {
      (listRuns as any).mockResolvedValueOnce([]);

      const res = await runsRouter.request('/proj-empty', {
        method: 'GET',
      });

      expect(res.status).toBe(200);
      const data = await res.json() as any;
      expect(data.runs).toEqual([]);
    });
  });

  describe('GET /detail/:id', () => {
    it('returns run details by ID', async () => {
      const mockRun = {
        id: 'run-123',
        projectId: 'proj-123',
        trainDatasetId: '550e8400-e29b-41d4-a716-446655440000',
        testDatasetId: '550e8400-e29b-41d4-a716-446655440001',
        targetColumn: 'churn',
        idColumn: undefined,
        taskType: 'classification' as const,
        metric: 'auc',
        cvStrategy: 'stratified_kfold',
        modelFamilies: ['logistic_regression'],
        status: RunStatus.CREATED,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (getRun as any).mockResolvedValueOnce(mockRun);

      const res = await runsRouter.request('/detail/run-123', {
        method: 'GET',
      });

      expect(res.status).toBe(200);
      const data = await res.json() as any;
      expect(data.id).toBe('run-123');
      expect(data.status).toBe('CREATED');
    });

    it('returns 404 for non-existent run', async () => {
      (getRun as any).mockResolvedValueOnce(null);

      const res = await runsRouter.request('/detail/run-nonexistent', {
        method: 'GET',
      });

      expect(res.status).toBe(404);
      const data = await res.json() as any;
      expect(data.error).toBeDefined();
      expect(data.error.code).toBe('RUN_NOT_FOUND');
    });
  });
});
