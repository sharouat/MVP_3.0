/**
 * Unit tests: Queue Service
 * Tests job queueing and processing
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { enqueueRun, getQueuedJob, markJobStarted, markJobCompleted, markJobFailed } from './queue-service';

// Mock database
vi.mock('../db/client', () => ({
  db: {
    query: vi.fn(),
    transaction: vi.fn(),
  },
}));

import { db } from '../db/client';

describe('Queue Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('enqueueRun', () => {
    it('creates a queued job for a run', async () => {
      const mockJob = {
        id: 'job-123',
        run_id: 'run-456',
        status: 'pending',
        created_at: new Date().toISOString(),
        started_at: null,
        completed_at: null,
        error_code: null,
        error_message: null,
      };

      (db.query as any).mockResolvedValueOnce({ rows: [mockJob] });

      const result = await enqueueRun('run-456');

      expect(result.id).toBe('job-123');
      expect(result.status).toBe('pending');
      expect(result.run_id).toBe('run-456');
      expect(db.query).toHaveBeenCalled();
    });

    it('stores job with run ID and pending status', async () => {
      const mockJob = {
        id: 'job-123',
        run_id: 'run-456',
        status: 'pending',
        created_at: new Date().toISOString(),
        started_at: null,
        completed_at: null,
        error_code: null,
        error_message: null,
      };

      (db.query as any).mockResolvedValueOnce({ rows: [mockJob] });

      await enqueueRun('run-456');

      const callArgs = (db.query as any).mock.calls[0][0];
      expect(callArgs).toContain('queued_jobs');
      expect(callArgs).toContain('run_id');
      expect(callArgs).toContain('status');
      expect((db.query as any).mock.calls[0][1]).toContain('pending');
    });
  });

  describe('getQueuedJob', () => {
    it('retrieves next pending job', async () => {
      const mockJob = {
        id: 'job-123',
        run_id: 'run-456',
        status: 'pending',
        created_at: new Date().toISOString(),
        started_at: null,
        completed_at: null,
        error_code: null,
        error_message: null,
      };

      (db.query as any).mockResolvedValueOnce({ rows: [mockJob] });

      const result = await getQueuedJob();

      expect(result?.id).toBe('job-123');
      expect(result?.status).toBe('pending');
      expect(db.query).toHaveBeenCalled();
    });

    it('returns null when no pending jobs', async () => {
      (db.query as any).mockResolvedValueOnce({ rows: [] });

      const result = await getQueuedJob();

      expect(result).toBeNull();
    });

    it('orders jobs by creation time (FIFO)', async () => {
      const mockJob = {
        id: 'job-123',
        run_id: 'run-456',
        status: 'pending',
        created_at: new Date().toISOString(),
        started_at: null,
        completed_at: null,
        error_code: null,
        error_message: null,
      };

      (db.query as any).mockResolvedValueOnce({ rows: [mockJob] });

      await getQueuedJob();

      const callArgs = (db.query as any).mock.calls[0][0];
      expect(callArgs).toContain('ORDER BY');
      expect(callArgs).toContain('created_at');
      expect(callArgs).toContain('ASC');
    });
  });

  describe('markJobStarted', () => {
    it('updates job status to started with timestamp', async () => {
      const mockJob = {
        id: 'job-123',
        run_id: 'run-456',
        status: 'started',
        created_at: new Date().toISOString(),
        started_at: new Date().toISOString(),
        completed_at: null,
        error_code: null,
        error_message: null,
      };

      (db.query as any).mockResolvedValueOnce({ rows: [mockJob] });

      const result = await markJobStarted('job-123');

      expect(result.status).toBe('started');
      expect(result.started_at).toBeDefined();
    });
  });

  describe('markJobCompleted', () => {
    it('updates job status to completed with timestamp', async () => {
      const mockJob = {
        id: 'job-123',
        run_id: 'run-456',
        status: 'completed',
        created_at: new Date().toISOString(),
        started_at: new Date().toISOString(),
        completed_at: new Date().toISOString(),
        error_code: null,
        error_message: null,
      };

      (db.query as any).mockResolvedValueOnce({ rows: [mockJob] });

      const result = await markJobCompleted('job-123');

      expect(result.status).toBe('completed');
      expect(result.completed_at).toBeDefined();
    });
  });

  describe('markJobFailed', () => {
    it('updates job status to failed with error details', async () => {
      const mockJob = {
        id: 'job-123',
        run_id: 'run-456',
        status: 'failed',
        created_at: new Date().toISOString(),
        started_at: new Date().toISOString(),
        completed_at: new Date().toISOString(),
        error_code: 'TIMEOUT',
        error_message: 'Job exceeded time limit',
      };

      (db.query as any).mockResolvedValueOnce({ rows: [mockJob] });

      const result = await markJobFailed('job-123', 'TIMEOUT', 'Job exceeded time limit');

      expect(result.status).toBe('failed');
      expect(result.error_code).toBe('TIMEOUT');
      expect(result.error_message).toBe('Job exceeded time limit');
    });
  });
});
