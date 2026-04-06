/**
 * Unit tests: Output Parser
 * Tests ARAMIS output parsing and metric extraction
 */

import { describe, it, expect } from 'vitest';
import { parseAramixOutput, getArtifactTypesToUpload } from './output-parser';

describe('Output Parser', () => {
  describe('parseAramixOutput', () => {
    it('extracts best score from ARAMIS output', () => {
      const output = `
        ARAMIS ML Pipeline Started
        Phase 1: Data Loading - 5000ms
        Best score: 0.95
        Phase 2: Modeling - 15000ms
        Artifacts written to output_path
      `;

      const parsed = parseAramixOutput(output);

      expect(parsed.best_score).toBe(0.95);
    });

    it('extracts phase durations', () => {
      const output = `
        Phase DataLoading: 5000ms
        Phase Modeling: 15000ms
        Phase Validation: 8000ms
      `;

      const parsed = parseAramixOutput(output);

      expect(parsed.phase_durations['dataloading']).toBe(5000);
      expect(parsed.phase_durations['modeling']).toBe(15000);
      expect(parsed.phase_durations['validation']).toBe(8000);
      expect(parsed.total_duration_ms).toBe(28000);
    });

    it('handles missing best score', () => {
      const output = `
        ARAMIS ML Pipeline Started
        Phase 1: Data Loading - 5000ms
        No score available
      `;

      const parsed = parseAramixOutput(output);

      expect(parsed.best_score).toBeNull();
    });

    it('detects artifact mentions', () => {
      const output = `
        Writing final_report.html
        Writing results.csv
        Complete
      `;

      const parsed = parseAramixOutput(output);

      expect(parsed.artifacts.length).toBeGreaterThan(0);
    });

    it('includes logs in output', () => {
      const stdout = 'ARAMIS output lines';
      const stderr = 'ARAMIS error output';

      const parsed = parseAramixOutput(stdout, stderr);

      expect(parsed.logs).toContain('ARAMIS output lines');
      expect(parsed.logs).toContain('ARAMIS error output');
    });
  });

  describe('getArtifactTypesToUpload', () => {
    it('returns artifact types based on config', () => {
      const config = {
        output: {
          final_report: true,
          feature_audit: true,
        },
        submission: {
          enabled: true,
        },
      };

      const types = getArtifactTypesToUpload(config);

      expect(types).toContain('report');
      expect(types).toContain('diagnostic');
      expect(types).toContain('export_csv');
      expect(types).toContain('log');
    });

    it('excludes disabled artifact types', () => {
      const config = {
        output: {
          final_report: false,
          feature_audit: false,
        },
        submission: {
          enabled: false,
        },
      };

      const types = getArtifactTypesToUpload(config);

      expect(types).toContain('log');
      expect(types).not.toContain('report');
      expect(types).not.toContain('diagnostic');
      expect(types).not.toContain('export_csv');
    });

    it('always includes logs', () => {
      const config = {};

      const types = getArtifactTypesToUpload(config);

      expect(types).toContain('log');
    });
  });
});
