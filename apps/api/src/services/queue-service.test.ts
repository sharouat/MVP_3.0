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

// Mock broadcast
vi.mock('../routes/updates', () => ({
  broadcastRunUpdate: vi.fn(),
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
    });
  });

  describe('markJobStarted', () => {
    it('updates job status to started and run status to RUNNING', async () => {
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

      (db.query as any)
        .mockResolvedValueOnce({ rows: [mockJob] }) // UPDATE queued_jobs
        .mockResolvedValueOnce({ rowCount: 1 });    // UPDATE runs

      const result = await markJobStarted('job-123');

      expect(result.status).toBe('started');
      expect(db.query).toHaveBeenCalledTimes(2);
    });
  });

  describe('markJobCompleted', () => {
    it('updates job status to completed and run status to COMPLETED', async () => {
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

      (db.query as any)
        .mockResolvedValueOnce({ rows: [mockJob] }) // UPDATE queued_jobs
        .mockResolvedValueOnce({ rowCount: 1 });    // UPDATE runs

      const result = await markJobCompleted('job-123');

      expect(result.status).toBe('completed');
      expect(db.query).toHaveBeenCalledTimes(2);
    });
  });

  describe('markJobFailed', () => {
    it('updates job status and run status to failed', async () => {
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

      (db.query as any)
        .mockResolvedValueOnce({ rows: [mockJob] }) // UPDATE queued_jobs
        .mockResolvedValueOnce({ rowCount: 1 });    // UPDATE runs

      const result = await markJobFailed('job-123', 'TIMEOUT', 'Job exceeded time limit');

      expect(result.status).toBe('failed');
      expect(result.error_code).toBe('TIMEOUT');
      expect(db.query).toHaveBeenCalledTimes(2);
    });
  });
});
