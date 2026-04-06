/**
 * Unit tests: Run Step Service
 * Tests run step tracking and event logging
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createRunStep, updateStepStatus, logRunEvent } from './run-step-service';

// Mock database
vi.mock('../db/client', () => ({
  db: {
    query: vi.fn(),
    transaction: vi.fn(),
  },
}));

import { db } from '../db/client';

describe('Run Step Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('createRunStep', () => {
    it('creates a new run step with pending status', async () => {
      const mockStep = {
        id: 'step-123',
        run_id: 'run-456',
        phase_code: 'data_validation',
        status: 'pending',
        created_at: new Date().toISOString(),
        started_at: null,
        finished_at: null,
        duration_ms: null,
      };

      (db.query as any).mockResolvedValueOnce({ rows: [mockStep] });

      const result = await createRunStep('run-456', 'data_validation');

      expect(result.id).toBe('step-123');
      expect(result.run_id).toBe('run-456');
      expect(result.phase_code).toBe('data_validation');
      expect(result.status).toBe('pending');
    });

    it('stores run_id and phase_code', async () => {
      const mockStep = {
        id: 'step-123',
        run_id: 'run-456',
        phase_code: 'feature_engineering',
        status: 'pending',
        created_at: new Date().toISOString(),
        started_at: null,
        finished_at: null,
        duration_ms: null,
      };

      (db.query as any).mockResolvedValueOnce({ rows: [mockStep] });

      await createRunStep('run-456', 'feature_engineering');

      const callArgs = (db.query as any).mock.calls[0][0];
      expect(callArgs).toContain('run_steps');
      expect(callArgs).toContain('run_id');
      expect(callArgs).toContain('phase_code');
    });
  });

  describe('updateStepStatus', () => {
    it('updates step status to running with timestamp', async () => {
      const mockStep = {
        id: 'step-123',
        run_id: 'run-456',
        phase_code: 'model_training',
        status: 'running',
        created_at: new Date().toISOString(),
        started_at: new Date().toISOString(),
        finished_at: null,
        duration_ms: null,
      };

      (db.query as any).mockResolvedValueOnce({ rows: [mockStep] });

      const result = await updateStepStatus('step-123', 'running');

      expect(result.status).toBe('running');
      expect(result.started_at).toBeDefined();
    });

    it('updates step status to completed with duration', async () => {
      const mockStep = {
        id: 'step-123',
        run_id: 'run-456',
        phase_code: 'model_training',
        status: 'completed',
        created_at: new Date().toISOString(),
        started_at: new Date().toISOString(),
        finished_at: new Date().toISOString(),
        duration_ms: 120000,
      };

      (db.query as any).mockResolvedValueOnce({ rows: [mockStep] });

      const result = await updateStepStatus('step-123', 'completed');

      expect(result.status).toBe('completed');
      expect(result.duration_ms).toBe(120000);
    });

    it('updates step status to failed', async () => {
      const mockStep = {
        id: 'step-123',
        run_id: 'run-456',
        phase_code: 'model_training',
        status: 'failed',
        created_at: new Date().toISOString(),
        started_at: new Date().toISOString(),
        finished_at: new Date().toISOString(),
        duration_ms: 30000,
      };

      (db.query as any).mockResolvedValueOnce({ rows: [mockStep] });

      const result = await updateStepStatus('step-123', 'failed');

      expect(result.status).toBe('failed');
      expect(result.finished_at).toBeDefined();
    });
  });

  describe('logRunEvent', () => {
    it('creates an event log entry for a run', async () => {
      const mockEvent = {
        id: 'event-123',
        run_id: 'run-456',
        event_type: 'phase_started',
        message: 'Data validation started',
        created_at: new Date().toISOString(),
      };

      (db.query as any).mockResolvedValueOnce({ rows: [mockEvent] });

      const result = await logRunEvent('run-456', 'phase_started', 'Data validation started');

      expect(result.id).toBe('event-123');
      expect(result.run_id).toBe('run-456');
      expect(result.event_type).toBe('phase_started');
      expect(result.message).toBe('Data validation started');
    });

    it('stores event with timestamp', async () => {
      const mockEvent = {
        id: 'event-123',
        run_id: 'run-456',
        event_type: 'error',
        message: 'Insufficient memory',
        created_at: new Date().toISOString(),
      };

      (db.query as any).mockResolvedValueOnce({ rows: [mockEvent] });

      await logRunEvent('run-456', 'error', 'Insufficient memory');

      const callArgs = (db.query as any).mock.calls[0][0];
      expect(callArgs).toContain('run_events');
      expect(callArgs).toContain('event_type');
      expect(callArgs).toContain('message');
    });

    it('logs progress updates', async () => {
      const mockEvent = {
        id: 'event-123',
        run_id: 'run-456',
        event_type: 'progress_update',
        message: '50% complete',
        created_at: new Date().toISOString(),
      };

      (db.query as any).mockResolvedValueOnce({ rows: [mockEvent] });

      const result = await logRunEvent('run-456', 'progress_update', '50% complete');

      expect(result.event_type).toBe('progress_update');
    });
  });
});
