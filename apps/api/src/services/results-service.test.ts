/**
 * Unit tests: Results Service
 * Tests metric storage and artifact registration
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  storeMetrics,
  registerArtifact,
  getArtifacts,
  getArtifactsByType,
} from './results-service';

// Mock database
vi.mock('../db/client', () => ({
  db: {
    query: vi.fn(),
  },
}));

import { db } from '../db/client';

describe('Results Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('storeMetrics', () => {
    it('stores run metrics', async () => {
      (db.query as any).mockResolvedValueOnce({
        rows: [{ id: 'run-123' }],
      });
      (db.query as any).mockResolvedValueOnce({
        rows: [{ id: 'eta-1' }],
      });

      const metrics = {
        best_score: 0.95,
        total_duration_ms: 120000,
        phase_durations: { phase1: 30000, phase2: 90000 },
        feature_count: 15,
        model_count: 5,
      };

      await storeMetrics('run-123', metrics);

      expect((db.query as any).mock.calls.length).toBe(2);
      expect((db.query as any).mock.calls[0][1]).toEqual(['run-123', 0.95]);
    });
  });

  describe('registerArtifact', () => {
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

      (db.query as any).mockResolvedValueOnce({
        rows: [mockArtifact],
      });

      const artifact = await registerArtifact(
        'run-123',
        'report',
        's3://bucket/run-123/report.html',
        'text/html',
        50000,
        'phase3'
      );

      expect(artifact.id).toBe('art-123');
      expect(artifact.artefact_type).toBe('report');
      expect((db.query as any).mock.calls[0][1]).toContain('run-123');
      expect((db.query as any).mock.calls[0][1]).toContain('report');
    });
  });

  describe('getArtifacts', () => {
    it('retrieves all artifacts for a run', async () => {
      const mockArtifacts = [
        {
          id: 'art-1',
          run_id: 'run-123',
          artefact_type: 'report',
          storage_key: 's3://bucket/run-123/report.html',
          content_type: 'text/html',
          size_bytes: 50000,
          created_at: new Date(),
        },
        {
          id: 'art-2',
          run_id: 'run-123',
          artefact_type: 'export_csv',
          storage_key: 's3://bucket/run-123/results.csv',
          content_type: 'text/csv',
          size_bytes: 10000,
          created_at: new Date(),
        },
      ];

      (db.query as any).mockResolvedValueOnce({
        rows: mockArtifacts,
      });

      const artifacts = await getArtifacts('run-123');

      expect(artifacts.length).toBe(2);
      expect(artifacts[0].artefact_type).toBe('report');
      expect(artifacts[1].artefact_type).toBe('export_csv');
    });

    it('returns empty array when no artifacts exist', async () => {
      (db.query as any).mockResolvedValueOnce({
        rows: [],
      });

      const artifacts = await getArtifacts('run-nonexistent');

      expect(artifacts).toEqual([]);
    });
  });

  describe('getArtifactsByType', () => {
    it('retrieves artifacts of specific type', async () => {
      const mockArtifacts = [
        {
          id: 'art-1',
          run_id: 'run-123',
          artefact_type: 'log',
          storage_key: 's3://bucket/run-123/log-phase1.txt',
          content_type: 'text/plain',
          size_bytes: 5000,
          created_at: new Date(),
        },
      ];

      (db.query as any).mockResolvedValueOnce({
        rows: mockArtifacts,
      });

      const artifacts = await getArtifactsByType('run-123', 'log');

      expect(artifacts.length).toBe(1);
      expect(artifacts[0].artefact_type).toBe('log');
      expect((db.query as any).mock.calls[0][1]).toContain('log');
    });
  });
});
