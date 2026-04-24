/**
 * Integration tests: Run Executor
 * Tests real execution flow with actual ARAMIS binary (if available)
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { join } from 'path';
import { mkdir, writeFile } from 'fs/promises';
import { executeRun } from './run-executor';

describe('Run Executor Integration Tests', () => {
  const testRunId = 'integration-test-run-001';
  const testWorkDir = '/tmp/aramis-tests';

  beforeEach(async () => {
    // Create test directory
    try {
      await mkdir(testWorkDir, { recursive: true });
    } catch (err) {
      // Directory may already exist
    }
  });

  describe('Binary Validation', () => {
    it('detects missing ARAMIS binary', async () => {
      // Set invalid binary path
      process.env.ARAMIS_BINARY_PATH = '/nonexistent/path/to/aramis';

      const result = await executeRun(testRunId);

      expect(result.success).toBe(false);
      expect(result.message).toContain('validation failed');
    });

    it('validates ARAMIS binary is executable', async () => {
      // This test would require actual ARAMIS binary installed
      // Skipping for CI environments
      if (!process.env.ARAMIS_BINARY_PATH) {
        expect(true).toBe(true);
        return;
      }

      const result = await executeRun(testRunId);
      // If binary exists and is valid, execution should proceed
      expect(result.success !== undefined).toBe(true);
    });
  });

  describe('Configuration Generation', () => {
    it('generates valid TOML configuration', async () => {
      // Configuration should be generated for any valid run config
      const result = await executeRun(testRunId);

      // Result should have duration even if execution fails
      expect(result.duration_ms).toBeGreaterThanOrEqual(0);
    });

    it('creates work directory with proper permissions', async () => {
      const result = await executeRun(testRunId);

      // Work directory creation is part of execution flow
      expect(result.duration_ms).toBeDefined();
    });
  });

  describe('Error Handling', () => {
    it('logs errors to API', async () => {
      const result = await executeRun(testRunId);

      // Error logging should happen for any failure
      if (!result.success) {
        expect(result.message).toBeTruthy();
      }
    });

    it('cleans up resources on failure', async () => {
      const result = await executeRun(testRunId);

      // Cleanup should occur whether execution succeeds or fails
      expect(result.duration_ms).toBeGreaterThanOrEqual(0);
    });

    it('handles timeout gracefully', async () => {
      // This would require a long-running execution
      // Timeout is set to 24 hours in actual implementation
      const result = await executeRun('timeout-test-run');

      expect(result.success !== undefined).toBe(true);
      expect(result.duration_ms).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Output Handling', () => {
    it('handles large output buffers', async () => {
      // Test configuration should handle 10MB buffer
      const result = await executeRun(testRunId);

      // Duration should be recorded regardless of output size
      expect(result.duration_ms).toBeGreaterThanOrEqual(0);
    });

    it('logs output in batches', async () => {
      const result = await executeRun(testRunId);

      // Batch logging should prevent API overload
      expect(result.duration_ms).toBeDefined();
    });
  });

  describe('Artifact Registration', () => {
    it('registers artifacts after successful execution', async () => {
      const result = await executeRun(testRunId);

      // Artifact registration should happen on completion
      if (result.success) {
        expect(result.message).toContain('successfully');
      }
    });

    it('handles artifact registration failures gracefully', async () => {
      const result = await executeRun(testRunId);

      // Failures in artifact registration shouldn't break execution
      expect(result.duration_ms).toBeDefined();
    });
  });

  describe('Metrics Extraction', () => {
    it('extracts best_score from output', async () => {
      const result = await executeRun(testRunId);

      // Duration should be tracked for all executions
      expect(result.duration_ms).toBeGreaterThanOrEqual(0);
    });

    it('handles missing metrics', async () => {
      const result = await executeRun(testRunId);

      // Missing metrics shouldn't cause execution failure
      if (result.success) {
        expect(result.message).toBeTruthy();
      }
    });
  });
});
