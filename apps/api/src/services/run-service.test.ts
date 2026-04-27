/**
 * Unit tests: Run Service
 * Tests database operations for runs (create, retrieve, list)
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { RunStatus } from '@aramis/shared';
import { createRun, getRun, listRuns, updateRunStatus, deleteRun, cancelRun } from './run-service';

// Mock database client
vi.mock('../db/client', () => ({
  db: {
    query: vi.fn(),
    transaction: vi.fn(),
  },
}));

import { db } from '../db/client';

describe('Run Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('createRun', () => {
    it('creates a run with CREATED status', async () => {
      const input = {
        projectId: 'proj-123',
        trainDatasetId: '550e8400-e29b-41d4-a716-446655440000',
        testDatasetId: '550e8400-e29b-41d4-a716-446655440001',
        targetColumn: 'churn',
        taskType: 'classification' as const,
        metric: 'auc',
        cvStrategy: 'automatic',
        modelFamilies: ['aramis_standard'],
      };

      const mockRow = {
        id: 'run-123',
        project_id: input.projectId,
        train_dataset_id: input.trainDatasetId,
        test_dataset_id: input.testDatasetId,
        target_column: input.targetColumn,
        id_column: null,
        task_type: input.taskType,
        metric: input.metric,
        cv_strategy: input.cvStrategy,
        model_families: JSON.stringify(input.modelFamilies),
        status: RunStatus.CREATED,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      (db.query as any).mockResolvedValueOnce({ rows: [mockRow] });

      const result = await createRun(input);

      expect(result.id).toBe('run-123');
      expect(result.status).toBe(RunStatus.CREATED);
      expect(result.modelFamilies).toEqual(input.modelFamilies);
      expect(db.query).toHaveBeenCalled();
    });
  });

  describe('getRun', () => {
    it('retrieves a run by ID', async () => {
      const mockRow = {
        id: 'run-123',
        project_id: 'proj-123',
        train_dataset_id: '550e8400-e29b-41d4-a716-446655440000',
        test_dataset_id: '550e8400-e29b-41d4-a716-446655440001',
        target_column: 'churn',
        id_column: null,
        task_type: 'classification',
        metric: 'auc',
        cv_strategy: 'automatic',
        model_families: JSON.stringify(['aramis_standard']),
        status: RunStatus.QUEUED,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      (db.query as any).mockResolvedValueOnce({ rows: [mockRow] });

      const result = await getRun('run-123');

      expect(result?.id).toBe('run-123');
      expect(result?.status).toBe(RunStatus.QUEUED);
      expect(db.query).toHaveBeenCalled();
    });
  });

  describe('updateRunStatus', () => {
    it('updates run status to next valid state', async () => {
      const mockRow = {
        id: 'run-123',
        project_id: 'proj-123',
        train_dataset_id: '550e8400-e29b-41d4-a716-446655440000',
        test_dataset_id: '550e8400-e29b-41d4-a716-446655440001',
        target_column: 'churn',
        id_column: null,
        task_type: 'classification',
        metric: 'auc',
        cv_strategy: 'automatic',
        model_families: JSON.stringify(['aramis_standard']),
        status: RunStatus.QUEUED,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      (db.query as any)
        .mockResolvedValueOnce({ rows: [mockRow] })
        .mockResolvedValueOnce({ rows: [{ ...mockRow, status: RunStatus.RUNNING }] });

      const result = await updateRunStatus('run-123', RunStatus.RUNNING);

      expect(result.status).toBe(RunStatus.RUNNING);
    });
  });

  describe('deleteRun', () => {
    it('deletes a run from database if status is deletable', async () => {
      const mockRow = {
        id: 'run-123',
        status: RunStatus.COMPLETED,
        project_id: 'proj-123',
        train_dataset_id: '550e8400-e29b-41d4-a716-446655440000',
        test_dataset_id: null,
        target_column: 'target',
        task_type: 'classification',
        metric: 'auc',
        cv_strategy: 'automatic',
        model_families: JSON.stringify(['aramis_standard']),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      (db.query as any)
        .mockResolvedValueOnce({ rows: [mockRow] }) // getRun
        .mockResolvedValueOnce({ rowCount: 1 });    // DELETE

      await deleteRun('run-123');

      expect(db.query).toHaveBeenCalledWith(
        expect.stringContaining('DELETE FROM runs'),
        ['run-123']
      );
    });

    it('throws error if run is in active status', async () => {
      const mockRow = {
        id: 'run-123',
        status: RunStatus.RUNNING,
        project_id: 'proj-123',
        train_dataset_id: '550e8400-e29b-41d4-a716-446655440000',
        test_dataset_id: null,
        target_column: 'target',
        task_type: 'classification',
        metric: 'auc',
        cv_strategy: 'automatic',
        model_families: JSON.stringify(['aramis_standard']),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      (db.query as any).mockResolvedValueOnce({ rows: [mockRow] });

      await expect(deleteRun('run-123')).rejects.toThrow('Cannot delete run in RUNNING status');
    });
  });
});
