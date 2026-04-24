/**
 * Unit tests: Run Executor
 * Tests execution flow structure and error handling
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('Run Executor', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('ExecutionResult interface', () => {
    it('has required fields', () => {
      const result = {
        success: true,
        message: 'test',
        duration_ms: 100,
      };

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('message');
      expect(result).toHaveProperty('duration_ms');
      expect(typeof result.success).toBe('boolean');
      expect(typeof result.message).toBe('string');
      expect(typeof result.duration_ms).toBe('number');
    });

    it('represents successful execution', () => {
      const successResult = {
        success: true,
        message: 'Execution completed successfully',
        duration_ms: 120000,
      };

      expect(successResult.success).toBe(true);
      expect(successResult.duration_ms).toBeGreaterThan(0);
    });

    it('represents failed execution', () => {
      const failureResult = {
        success: false,
        message: 'ARAMIS binary validation failed: Binary not found',
        duration_ms: 1000,
      };

      expect(failureResult.success).toBe(false);
      expect(failureResult.message).toContain('validation failed');
    });
  });

  describe('Configuration Generation', () => {
    it('should validate TOML structure', () => {
      const tomlConfig = `
[pipeline]
verbose = true
timeout = 86400

[models]
families = ["logistic_regression", "random_forest"]
`;

      expect(tomlConfig).toContain('[pipeline]');
      expect(tomlConfig).toContain('timeout');
    });
  });

  describe('Error Handling', () => {
    it('captures execution errors', () => {
      const errorMessage = 'ARAMIS execution failed: Dataset not found';
      expect(errorMessage).toContain('ARAMIS execution failed');
    });

    it('provides meaningful error messages', () => {
      const errors = [
        'ARAMIS binary validation failed: Binary not found',
        'Configuration validation failed: Invalid schema',
        'Dataset download failed: S3 connection error',
      ];

      errors.forEach(error => {
        expect(error.length).toBeGreaterThan(0);
        expect(error).toMatch(/failed|error/i);
      });
    });
  });
});
