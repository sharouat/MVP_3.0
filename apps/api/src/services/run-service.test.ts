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
        cvStrategy: 'stratified_kfold',
        modelFamilies: ['logistic_regression', 'xgboost'],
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

    it('stores all 8 required parameters', async () => {
      const input = {
        projectId: 'proj-123',
        trainDatasetId: '550e8400-e29b-41d4-a716-446655440000',
        testDatasetId: '550e8400-e29b-41d4-a716-446655440001',
        targetColumn: 'churn',
        taskType: 'classification' as const,
        metric: 'auc',
        cvStrategy: 'stratified_kfold',
        modelFamilies: ['logistic_regression', 'xgboost'],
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

      await createRun(input);

      const callArgs = (db.query as any).mock.calls[0][0];
      expect(callArgs).toContain('train_dataset_id');
      expect(callArgs).toContain('test_dataset_id');
      expect(callArgs).toContain('target_column');
      expect(callArgs).toContain('task_type');
      expect(callArgs).toContain('metric');
      expect(callArgs).toContain('cv_strategy');
      expect(callArgs).toContain('model_families');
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
        cv_strategy: 'stratified_kfold',
        model_families: JSON.stringify(['logistic_regression']),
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

    it('returns null if run not found', async () => {
      (db.query as any).mockResolvedValueOnce({ rows: [] });

      const result = await getRun('nonexistent-id');

      expect(result).toBeNull();
    });
  });

  describe('listRuns', () => {
    it('lists runs for a project', async () => {
      const mockRows = [
        {
          id: 'run-1',
          project_id: 'proj-123',
          train_dataset_id: '550e8400-e29b-41d4-a716-446655440000',
          test_dataset_id: '550e8400-e29b-41d4-a716-446655440001',
          target_column: 'churn',
          id_column: null,
          task_type: 'classification',
          metric: 'auc',
          cv_strategy: 'stratified_kfold',
          model_families: JSON.stringify(['logistic_regression']),
          status: RunStatus.CREATED,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        {
          id: 'run-2',
          project_id: 'proj-123',
          train_dataset_id: '550e8400-e29b-41d4-a716-446655440000',
          test_dataset_id: '550e8400-e29b-41d4-a716-446655440001',
          target_column: 'churn',
          id_column: null,
          task_type: 'classification',
          metric: 'auc',
          cv_strategy: 'stratified_kfold',
          model_families: JSON.stringify(['xgboost']),
          status: RunStatus.QUEUED,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ];

      (db.query as any).mockResolvedValueOnce({ rows: mockRows });

      const result = await listRuns('proj-123');

      expect(result.length).toBe(2);
      expect(result[0].id).toBe('run-1');
      expect(result[1].id).toBe('run-2');
      expect(db.query).toHaveBeenCalled();
    });

    it('returns empty list if no runs', async () => {
      (db.query as any).mockResolvedValueOnce({ rows: [] });

      const result = await listRuns('proj-123');

      expect(result).toEqual([]);
    });

    it('orders runs by creation date descending', async () => {
      const mockRows = [
        {
          id: 'run-2',
          project_id: 'proj-123',
          train_dataset_id: '550e8400-e29b-41d4-a716-446655440000',
          test_dataset_id: '550e8400-e29b-41d4-a716-446655440001',
          target_column: 'churn',
          id_column: null,
          task_type: 'classification',
          metric: 'auc',
          cv_strategy: 'stratified_kfold',
          model_families: JSON.stringify(['logistic_regression']),
          status: RunStatus.CREATED,
          created_at: new Date('2026-04-06').toISOString(),
          updated_at: new Date().toISOString(),
        },
        {
          id: 'run-1',
          project_id: 'proj-123',
          train_dataset_id: '550e8400-e29b-41d4-a716-446655440000',
          test_dataset_id: '550e8400-e29b-41d4-a716-446655440001',
          target_column: 'churn',
          id_column: null,
          task_type: 'classification',
          metric: 'auc',
          cv_strategy: 'stratified_kfold',
          model_families: JSON.stringify(['xgboost']),
          status: RunStatus.CREATED,
          created_at: new Date('2026-04-05').toISOString(),
          updated_at: new Date().toISOString(),
        },
      ];

      (db.query as any).mockResolvedValueOnce({ rows: mockRows });

      await listRuns('proj-123');

      const callArgs = (db.query as any).mock.calls[0][0];
      expect(callArgs).toContain('ORDER BY');
      expect(callArgs).toContain('DESC');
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
        cv_strategy: 'stratified_kfold',
        model_families: JSON.stringify(['logistic_regression']),
        status: RunStatus.QUEUED,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      // First call returns existing run, second call returns updated run
      (db.query as any)
        .mockResolvedValueOnce({ rows: [mockRow] })
        .mockResolvedValueOnce({ rows: [{ ...mockRow, status: RunStatus.RUNNING }] });

      const result = await updateRunStatus('run-123', RunStatus.RUNNING);

      expect(result.status).toBe(RunStatus.RUNNING);
      expect(db.query).toHaveBeenCalledTimes(2);
    });

    it('throws error for invalid state transition', async () => {
      const mockRow = {
        id: 'run-123',
        project_id: 'proj-123',
        train_dataset_id: '550e8400-e29b-41d4-a716-446655440000',
        test_dataset_id: '550e8400-e29b-41d4-a716-446655440001',
        target_column: 'churn',
        id_column: null,
        task_type: 'classification',
        metric: 'auc',
        cv_strategy: 'stratified_kfold',
        model_families: JSON.stringify(['logistic_regression']),
        status: RunStatus.COMPLETED,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      (db.query as any).mockResolvedValueOnce({ rows: [mockRow] });

      // Try to transition from COMPLETED to QUEUED (invalid)
      expect(() =>
        updateRunStatus('run-123', RunStatus.QUEUED)
      ).rejects.toThrow('Invalid state transition');
    });
  });

  describe('cancelRun', () => {
    it('cancels a run in QUEUED status', async () => {
      const mockRow = {
        id: 'run-123',
        project_id: 'proj-123',
        train_dataset_id: '550e8400-e29b-41d4-a716-446655440000',
        test_dataset_id: '550e8400-e29b-41d4-a716-446655440001',
        target_column: 'churn',
        id_column: null,
        task_type: 'classification',
        metric: 'auc',
        cv_strategy: 'stratified_kfold',
        model_families: JSON.stringify(['logistic_regression']),
        status: RunStatus.QUEUED,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      // First call returns existing run, second call returns cancelled run
      (db.query as any)
        .mockResolvedValueOnce({ rows: [mockRow] })
        .mockResolvedValueOnce({ rows: [{ ...mockRow, status: RunStatus.CANCELLED }] });

      const result = await cancelRun('run-123');

      expect(result.status).toBe(RunStatus.CANCELLED);
      expect(db.query).toHaveBeenCalledTimes(2);
    });

    it('throws error when cancelling completed run', async () => {
      const mockRow = {
        id: 'run-123',
        project_id: 'proj-123',
        train_dataset_id: '550e8400-e29b-41d4-a716-446655440000',
        test_dataset_id: '550e8400-e29b-41d4-a716-446655440001',
        target_column: 'churn',
        id_column: null,
        task_type: 'classification',
        metric: 'auc',
        cv_strategy: 'stratified_kfold',
        model_families: JSON.stringify(['logistic_regression']),
        status: RunStatus.COMPLETED,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      (db.query as any).mockResolvedValueOnce({ rows: [mockRow] });

      await expect(cancelRun('run-123')).rejects.toThrow('Cannot cancel run');
    });
  });

  describe('deleteRun', () => {
    it('deletes a run from database', async () => {
      (db.query as any).mockResolvedValueOnce({ rows: [] });

      await deleteRun('run-123');

      expect(db.query).toHaveBeenCalledWith(
        expect.stringContaining('DELETE FROM runs'),
        ['run-123']
      );
    });
  });
});
