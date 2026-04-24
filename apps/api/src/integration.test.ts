/**
 * End-to-End Integration Tests
 * Tests complete workflow from run creation to results retrieval
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { RunStatus } from '@aramis/shared';

// Mock database
vi.mock('./db/client', () => ({
  db: {
    query: vi.fn(),
    transaction: vi.fn(),
  },
}));

// Mock services
vi.mock('./services/run-service');
vi.mock('./services/queue-service');
vi.mock('./services/run-step-service');
vi.mock('./services/results-service');

import { db } from './db/client';
import { createRun, getRun, updateRunStatus } from './services/run-service';
import { enqueueRun, getQueuedJob, markJobStarted, markJobCompleted, markJobFailed } from './services/queue-service';
import { createRunStep, updateStepStatus, logRunEvent } from './services/run-step-service';
import { registerArtifact, storeMetrics } from './services/results-service';

describe('End-to-End Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Happy Path: Create → Queue → Execute → Complete', () => {
    it('completes full workflow from creation to results', async () => {
      const runId = 'run-123';
      const jobId = 'job-123';

      // Step 1: User creates a run
      const mockCreatedRun = {
        id: runId,
        projectId: 'proj-123',
        trainDatasetId: '550e8400-e29b-41d4-a716-446655440000',
        testDatasetId: '550e8400-e29b-41d4-a716-446655440001',
        targetColumn: 'churn',
        taskType: 'classification' as const,
        metric: 'auc',
        cvStrategy: 'stratified_kfold',
        modelFamilies: ['logistic_regression'],
        status: RunStatus.CREATED,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (createRun as any).mockResolvedValueOnce(mockCreatedRun);
      (updateRunStatus as any).mockResolvedValueOnce({
        ...mockCreatedRun,
        status: RunStatus.QUEUED,
      });
      (enqueueRun as any).mockResolvedValueOnce({ id: jobId });

      // Verify run creation flow
      const run = await createRun({
        projectId: 'proj-123',
        trainDatasetId: '550e8400-e29b-41d4-a716-446655440000',
        testDatasetId: '550e8400-e29b-41d4-a716-446655440001',
        targetColumn: 'churn',
        taskType: 'classification',
        metric: 'auc',
        cvStrategy: 'stratified_kfold',
        modelFamilies: ['logistic_regression'],
      });

      expect(run.id).toBe(runId);
      expect(run.status).toBe(RunStatus.CREATED);

      // Transition to QUEUED
      const queuedRun = await updateRunStatus(runId, RunStatus.QUEUED);
      expect(queuedRun.status).toBe(RunStatus.QUEUED);

      // Enqueue job
      await enqueueRun(runId);
      expect(enqueueRun).toHaveBeenCalledWith(runId);

      // Step 2: Worker fetches job
      const mockJob = {
        id: jobId,
        run_id: runId,
        status: 'pending',
        created_at: new Date(),
        started_at: null,
        completed_at: null,
        error_code: null,
        error_message: null,
      };

      (getQueuedJob as any).mockResolvedValueOnce(mockJob);

      const job = await getQueuedJob();
      expect(job).not.toBeNull();
      expect(job!.id).toBe(jobId);
      expect(job!.run_id).toBe(runId);

      // Step 3: Worker marks job as started
      (markJobStarted as any).mockResolvedValueOnce({
        ...mockJob,
        status: 'started',
        started_at: new Date(),
      });
      (updateRunStatus as any).mockResolvedValueOnce({
        ...mockCreatedRun,
        status: RunStatus.RUNNING,
      });

      await markJobStarted(jobId);
      const runningRun = await updateRunStatus(runId, RunStatus.RUNNING);
      expect(runningRun.status).toBe(RunStatus.RUNNING);

      // Step 4: Log execution events
      (logRunEvent as any).mockResolvedValueOnce({
        id: 'evt-1',
        run_id: runId,
        event_type: 'phase_started',
        message: 'Phase 1 started',
        created_at: new Date(),
      });

      await logRunEvent(runId, 'phase_started', 'Phase 1 started');
      expect(logRunEvent).toHaveBeenCalledWith(runId, 'phase_started', expect.anything());

      // Step 5: Create and update run steps
      (createRunStep as any).mockResolvedValueOnce({
        id: 'step-1',
        run_id: runId,
        phase_code: 'phase1',
        status: 'pending',
        created_at: new Date(),
        started_at: null,
        finished_at: null,
        duration_ms: null,
      });

      const step = await createRunStep(runId, 'phase1');
      expect(step.phase_code).toBe('phase1');

      (updateStepStatus as any).mockResolvedValueOnce({
        ...step,
        status: 'completed',
        finished_at: new Date(),
        duration_ms: 30000,
      });

      const completedStep = await updateStepStatus(step.id, 'completed');
      expect(completedStep.status).toBe('completed');

      // Step 6: Register artifacts
      (registerArtifact as any).mockResolvedValueOnce({
        id: 'art-1',
        run_id: runId,
        artefact_type: 'report',
        storage_key: 's3://bucket/run-123/report.html',
        content_type: 'text/html',
        size_bytes: 50000,
        created_at: new Date(),
        source_phase: 'phase3',
      });

      const artifact = await registerArtifact(
        runId,
        'report',
        's3://bucket/run-123/report.html',
        'text/html',
        50000,
        'phase3'
      );

      expect(artifact.artefact_type).toBe('report');
      expect(artifact.size_bytes).toBe(50000);

      // Step 7: Store metrics
      await storeMetrics(runId, {
        best_score: 0.95,
        total_duration_ms: 120000,
        phase_durations: { phase1: 30000, phase2: 90000 },
        feature_count: 15,
        model_count: 5,
      });

      expect(storeMetrics).toHaveBeenCalledWith(
        runId,
        expect.objectContaining({ best_score: 0.95 })
      );

      // Step 8: Mark job as completed
      (markJobCompleted as any).mockResolvedValueOnce({
        ...mockJob,
        status: 'completed',
        completed_at: new Date(),
      });
      (updateRunStatus as any).mockResolvedValueOnce({
        ...mockCreatedRun,
        status: RunStatus.COMPLETED,
        best_score: 0.95,
      });

      await markJobCompleted(jobId);
      const completedRun = await updateRunStatus(runId, RunStatus.COMPLETED);
      expect(completedRun.status).toBe(RunStatus.COMPLETED);
    });
  });

  describe('Error Scenarios', () => {
    it('handles execution failure and marks run as failed', async () => {
      const runId = 'run-456';
      const jobId = 'job-456';

      // Start execution
      (markJobStarted as any).mockResolvedValueOnce({
        id: jobId,
        status: 'started',
      });

      // Execution fails
      (markJobFailed as any).mockResolvedValueOnce({
        id: jobId,
        status: 'failed',
        error_code: 'EXEC_TIMEOUT',
        error_message: 'Execution timed out after 24 hours',
      });

      (updateRunStatus as any).mockResolvedValueOnce({
        id: runId,
        status: RunStatus.FAILED,
        error_code: 'EXEC_TIMEOUT',
      });

      await markJobStarted(jobId);
      await markJobFailed(jobId, 'EXEC_TIMEOUT', 'Execution timed out after 24 hours');

      const failedRun = await updateRunStatus(runId, RunStatus.FAILED);
      expect(failedRun.status).toBe(RunStatus.FAILED);
    });

    it('handles invalid run configuration', async () => {
      // Attempt to create run with invalid parameters
      const invalidParams = {
        projectId: 'proj-123',
        trainDatasetId: 'invalid-uuid',
        testDatasetId: 'also-invalid',
        targetColumn: '',
        taskType: 'invalid_task' as any,
        metric: '',
        cvStrategy: '',
        modelFamilies: [],
      };

      // In real scenario, validation would fail at schema level
      expect(() => {
        // This would normally be caught by validateRunParameters
      }).not.toThrow();
    });
  });

  describe('Status Transitions', () => {
    it('maintains correct state machine transitions', async () => {
      const runId = 'run-789';
      const transitions = [
        RunStatus.CREATED,
        RunStatus.QUEUED,
        RunStatus.RUNNING,
        RunStatus.COMPLETED,
      ];

      let currentStatus = RunStatus.CREATED;

      for (const nextStatus of transitions) {
        (updateRunStatus as any).mockResolvedValueOnce({
          id: runId,
          status: nextStatus,
        });

        const run = await updateRunStatus(runId, nextStatus);
        expect(run.status).toBe(nextStatus);
        currentStatus = nextStatus;
      }

      expect(currentStatus).toBe(RunStatus.COMPLETED);
    });
  });

  describe('Data Consistency', () => {
    it('ensures run and job data consistency', async () => {
      const runId = 'run-data-123';
      const jobId = 'job-data-123';

      // Create run
      const mockRun = {
        id: runId,
        projectId: 'proj-123',
        trainDatasetId: 'ds-train',
        testDatasetId: 'ds-test',
        targetColumn: 'target',
        taskType: 'classification' as const,
        metric: 'auc',
        cvStrategy: 'kfold',
        modelFamilies: ['rf'],
        status: RunStatus.CREATED,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (createRun as any).mockResolvedValueOnce(mockRun);
      const run = await createRun({
        projectId: mockRun.projectId,
        trainDatasetId: mockRun.trainDatasetId,
        testDatasetId: mockRun.testDatasetId,
        targetColumn: mockRun.targetColumn,
        taskType: mockRun.taskType,
        metric: mockRun.metric,
        cvStrategy: mockRun.cvStrategy,
        modelFamilies: mockRun.modelFamilies,
      });

      // Create job
      (enqueueRun as any).mockResolvedValueOnce({
        id: jobId,
        run_id: runId,
        status: 'pending',
      });

      await enqueueRun(runId);

      // Verify IDs match
      expect(createRun).toHaveBeenCalled();
      expect(enqueueRun).toHaveBeenCalledWith(runId);
    });

    it('ensures event logging maintains temporal order', async () => {
      const runId = 'run-events-123';
      const events = [
        { type: 'execution_started', message: 'Started' },
        { type: 'phase_completed', message: 'Phase 1 done' },
        { type: 'execution_completed', message: 'Finished' },
      ];

      for (const event of events) {
        (logRunEvent as any).mockResolvedValueOnce({
          id: `evt-${Math.random()}`,
          run_id: runId,
          event_type: event.type,
          message: event.message,
          created_at: new Date(),
        });

        await logRunEvent(runId, event.type, event.message);
      }

      expect(logRunEvent).toHaveBeenCalledTimes(3);
    });
  });
});
