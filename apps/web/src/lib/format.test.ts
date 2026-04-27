import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

// ── Unit tests ────────────────────────────────────────────────────────────────

describe('src/lib/format.ts — formatDuration', () => {
  it('formats sub-second durations in ms', async () => {
    const { formatDuration } = await import('./format');
    expect(formatDuration(500)).toBe('500ms');
  });

  it('formats second-range durations with one decimal', async () => {
    const { formatDuration } = await import('./format');
    expect(formatDuration(3500)).toBe('3.5s');
  });

  it('formats minute-range durations as Xm Ys', async () => {
    const { formatDuration } = await import('./format');
    expect(formatDuration(90_000)).toBe('1m 30s');
  });

  it('formats hour-range durations as Xh Ym', async () => {
    const { formatDuration } = await import('./format');
    expect(formatDuration(3_660_000)).toBe('1h 1m');
  });

  it('returns — for null', async () => {
    const { formatDuration } = await import('./format');
    expect(formatDuration(null)).toBe('—');
  });

  it('returns — for undefined', async () => {
    const { formatDuration } = await import('./format');
    expect(formatDuration(undefined)).toBe('—');
  });

  it('accepts unit="s" and converts seconds to ms before formatting', async () => {
    const { formatDuration } = await import('./format');
    expect(formatDuration(90, 's')).toBe('1m 30s');
  });

  it('accepts unit="s" with hour-level values', async () => {
    const { formatDuration } = await import('./format');
    expect(formatDuration(3660, 's')).toBe('1h 1m');
  });
});

describe('src/lib/format.ts — formatMetricName', () => {
  it('replaces underscores with spaces', async () => {
    const { formatMetricName } = await import('./format');
    expect(formatMetricName('roc_auc')).toBe('Roc Auc');
  });

  it('capitalises each word', async () => {
    const { formatMetricName } = await import('./format');
    expect(formatMetricName('mean_absolute_error')).toBe('Mean Absolute Error');
  });

  it('handles single-word metrics', async () => {
    const { formatMetricName } = await import('./format');
    expect(formatMetricName('accuracy')).toBe('Accuracy');
  });
});

// ── Consumer contract: no local duplicate definitions ─────────────────────────

const cwd = process.cwd();

function read(rel: string) {
  return readFileSync(resolve(cwd, rel), 'utf-8');
}

describe('format.ts — consumer files must not have local definitions', () => {
  it('ResultsDashboard.tsx imports formatDuration from @/lib/format', () => {
    const src = read('src/components/ResultsDashboard.tsx');
    expect(src).not.toMatch(/^function formatDuration/m);
    expect(src).toContain("from '@/lib/format'");
  });

  it('RunTimeline.tsx imports formatDuration from @/lib/format', () => {
    const src = read('src/components/RunTimeline.tsx');
    expect(src).not.toMatch(/^function formatDuration/m);
    expect(src).toContain("from '@/lib/format'");
  });

  it('PhaseBreakdown.tsx imports formatDuration from @/lib/format', () => {
    const src = read('src/components/PhaseBreakdown.tsx');
    expect(src).not.toMatch(/^function formatDuration/m);
    expect(src).toContain("from '@/lib/format'");
  });

  it('exportPdf.ts imports formatDuration from @/lib/format', () => {
    const src = read('src/lib/exportPdf.ts');
    expect(src).not.toMatch(/^function formatDuration/m);
    expect(src).toContain("from '@/lib/format'");
  });

  it('config/page.tsx imports formatDuration from @/lib/format', () => {
    const src = read('src/app/runs/[id]/config/page.tsx');
    expect(src).not.toMatch(/^function formatDuration/m);
    expect(src).not.toMatch(/^function formatMetricName/m);
    expect(src).toContain("from '@/lib/format'");
  });

  it('analytics/page.tsx imports formatMetricName from @/lib/format', () => {
    const src = read('src/app/runs/[id]/analytics/page.tsx');
    expect(src).not.toMatch(/^function formatMetricName/m);
    expect(src).toContain("from '@/lib/format'");
  });

  it('features/page.tsx imports formatMetricName from @/lib/format', () => {
    const src = read('src/app/runs/[id]/features/page.tsx');
    expect(src).not.toMatch(/^function formatMetricName/m);
    expect(src).toContain("from '@/lib/format'");
  });

  it('features/engineering/page.tsx imports formatMetricName from @/lib/format', () => {
    const src = read('src/app/runs/[id]/features/engineering/page.tsx');
    expect(src).not.toMatch(/^function formatMetricName/m);
    expect(src).toContain("from '@/lib/format'");
  });

  it('features/matrix/page.tsx imports formatMetricName from @/lib/format', () => {
    const src = read('src/app/runs/[id]/features/matrix/page.tsx');
    expect(src).not.toMatch(/^function formatMetricName/m);
    expect(src).toContain("from '@/lib/format'");
  });

  it('features/[featureId]/page.tsx imports formatMetricName from @/lib/format', () => {
    const src = read('src/app/runs/[id]/features/[featureId]/page.tsx');
    expect(src).not.toMatch(/^function formatMetricName/m);
    expect(src).toContain("from '@/lib/format'");
  });
});
