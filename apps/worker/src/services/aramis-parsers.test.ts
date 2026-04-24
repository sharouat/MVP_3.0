/**
 * Unit tests for ARAMIS-specific output parsers.
 *
 * These parsers are the contract boundary between the ARAMIS binary and the
 * ARAMIS UI: if ARAMIS ever changes its output format, these tests must fail
 * loudly rather than silently degrading the dashboard.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, writeFile, rm, mkdir } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import {
  parseFinalMetrics,
  parseFinalReport,
  parseNestedCvStds,
} from './output-parser';

let tmpRoot: string;

beforeEach(async () => {
  tmpRoot = await mkdtemp(join(tmpdir(), 'aramis-parser-'));
});

afterEach(async () => {
  await rm(tmpRoot, { recursive: true, force: true });
});

// ── parseFinalMetrics ────────────────────────────────────────────────────────

describe('parseFinalMetrics', () => {
  it('parses pipe-delimited model scores and baselines', async () => {
    const content = [
      'lightgbm|primary|auc|0.9234|0.7512|0.1722',
      'xgboost|primary|auc|0.9187|0.7512|0.1675',
      'random_forest|primary|auc|0.8901|0.7512|0.1389',
    ].join('\n');
    await writeFile(join(tmpRoot, 'final_metrics.txt'), content, 'utf-8');

    const out = await parseFinalMetrics(tmpRoot);

    expect(out.model_scores).toEqual({
      lightgbm: 0.9234,
      xgboost: 0.9187,
      random_forest: 0.8901,
    });
    expect(out.baseline_scores.lightgbm).toBe(0.7512);
  });

  it('returns empty records when file is missing (no crash)', async () => {
    const out = await parseFinalMetrics(tmpRoot);
    expect(out.model_scores).toEqual({});
    expect(out.baseline_scores).toEqual({});
  });

  it('silently skips malformed lines', async () => {
    const content = [
      'lightgbm|primary|auc|0.9234|0.7512|0.1722',
      'garbage line with nothing useful',
      '',
      'xgboost|primary|auc|NaN|0.7512|0.0',  // NaN score rejected
      'random_forest|primary|auc|0.8901|0.7512|0.1389',
    ].join('\n');
    await writeFile(join(tmpRoot, 'final_metrics.txt'), content, 'utf-8');

    const out = await parseFinalMetrics(tmpRoot);

    expect(Object.keys(out.model_scores).sort()).toEqual(['lightgbm', 'random_forest']);
    expect(out.model_scores.lightgbm).toBe(0.9234);
  });

  it('handles a single-row file', async () => {
    await writeFile(
      join(tmpRoot, 'final_metrics.txt'),
      'only_model|primary|rmse|0.1234|0.5000|-0.3766',
      'utf-8'
    );
    const out = await parseFinalMetrics(tmpRoot);
    expect(out.model_scores.only_model).toBe(0.1234);
    expect(out.baseline_scores.only_model).toBe(0.5);
  });
});

// ── parseFinalReport ─────────────────────────────────────────────────────────

describe('parseFinalReport', () => {
  it('extracts n_train, n_test and repro_seed', async () => {
    const content = [
      'run_id: abc-123',
      'n_train: 45000',
      'n_test: 5000',
      'repro_seed: 42',
      'other_field: ignored',
    ].join('\n');
    await writeFile(join(tmpRoot, 'final_report.txt'), content, 'utf-8');

    const out = await parseFinalReport(tmpRoot);

    expect(out.n_train).toBe(45000);
    expect(out.n_test).toBe(5000);
    expect(out.repro_seed).toBe(42);
  });

  it('returns nulls when file is missing', async () => {
    const out = await parseFinalReport(tmpRoot);
    expect(out).toEqual({ n_train: null, n_test: null, repro_seed: null });
  });

  it('returns nulls for fields that are absent from the file', async () => {
    await writeFile(
      join(tmpRoot, 'final_report.txt'),
      'n_train: 1000\nonly_half_present: true',
      'utf-8'
    );
    const out = await parseFinalReport(tmpRoot);
    expect(out.n_train).toBe(1000);
    expect(out.n_test).toBeNull();
    expect(out.repro_seed).toBeNull();
  });

  it('handles large seed values (BIGINT range)', async () => {
    await writeFile(
      join(tmpRoot, 'final_report.txt'),
      'repro_seed: 9007199254740991',  // Number.MAX_SAFE_INTEGER
      'utf-8'
    );
    const out = await parseFinalReport(tmpRoot);
    expect(out.repro_seed).toBe(9007199254740991);
  });
});

// ── parseNestedCvStds ────────────────────────────────────────────────────────

describe('parseNestedCvStds', () => {
  it('extracts per-model std from NESTED_CV_ESTIMATE lines', async () => {
    const auditPath = join(tmpRoot, 'audit.log');
    const content = [
      '2026-04-14T10:00:00Z|run-1|Phase1Screening|OK|started',
      '2026-04-14T10:05:00Z|run-1|Phase4Submission|OK|NESTED_CV_ESTIMATE|model=lightgbm|mean=0.9234|std=0.0123',
      '2026-04-14T10:05:01Z|run-1|Phase4Submission|OK|NESTED_CV_ESTIMATE|model=xgboost|mean=0.9187|std=0.0156',
      '2026-04-14T10:05:02Z|run-1|Phase4Submission|OK|completed',
    ].join('\n');
    await writeFile(auditPath, content, 'utf-8');

    const stds = await parseNestedCvStds(auditPath);

    expect(stds).toEqual({ lightgbm: 0.0123, xgboost: 0.0156 });
  });

  it('returns {} when audit file is absent', async () => {
    const stds = await parseNestedCvStds(join(tmpRoot, 'does-not-exist.log'));
    expect(stds).toEqual({});
  });

  it('skips lines without NESTED_CV_ESTIMATE token', async () => {
    const auditPath = join(tmpRoot, 'audit.log');
    await writeFile(
      auditPath,
      [
        '2026-04-14|run|SomeStep|OK|foo=bar|model=x|std=0.5',  // no NESTED_CV_ESTIMATE
        '2026-04-14|run|Phase4Submission|OK|NESTED_CV_ESTIMATE|model=real|mean=0.9|std=0.01',
      ].join('\n'),
      'utf-8'
    );
    const stds = await parseNestedCvStds(auditPath);
    expect(stds).toEqual({ real: 0.01 });
  });

  it('handles scientific notation in std values', async () => {
    const auditPath = join(tmpRoot, 'audit.log');
    await writeFile(
      auditPath,
      '2026-04-14|r|Phase4Submission|OK|NESTED_CV_ESTIMATE|model=m|mean=0.5|std=1.23e-4',
      'utf-8'
    );
    const stds = await parseNestedCvStds(auditPath);
    expect(stds.m).toBeCloseTo(0.000123, 10);
  });

  it('ignores malformed std values', async () => {
    const auditPath = join(tmpRoot, 'audit.log');
    await writeFile(
      auditPath,
      [
        '2026-04-14|r|Phase4Submission|OK|NESTED_CV_ESTIMATE|model=bad|mean=0.5|std=NaN',
        '2026-04-14|r|Phase4Submission|OK|NESTED_CV_ESTIMATE|model=good|mean=0.5|std=0.02',
      ].join('\n'),
      'utf-8'
    );
    const stds = await parseNestedCvStds(auditPath);
    expect(stds.good).toBe(0.02);
    expect(stds.bad).toBeUndefined();
  });
});
