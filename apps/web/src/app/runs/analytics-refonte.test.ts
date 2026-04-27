import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const src = readFileSync(
  resolve(process.cwd(), 'src/app/runs/[id]/analytics/page.tsx'),
  'utf-8'
);

describe('analytics/page.tsx — Sprint 2 refonte', () => {
  it('does not contain the decorative Longitudinal Correlation Analysis section', () => {
    expect(src).not.toContain('Longitudinal Correlation Analysis');
  });

  it('exposes a toSparkHeights helper for real sparklines', () => {
    expect(src).toContain('toSparkHeights');
  });

  it('toSparkHeights is called in the metricCards block (derived from scores)', () => {
    // Ensure there is at least one call to toSparkHeights() in the JSX/data building
    const callMatches = [...src.matchAll(/toSparkHeights\s*\(/g)];
    // 1 definition + at least 2 call sites
    expect(callMatches.length).toBeGreaterThanOrEqual(3);
  });
});

describe('analytics/page.tsx — DemoNotice accuracy (trajectory = données réelles)', () => {
  it('DemoNotice ne dit pas que le longitudinal chart / trajectory est illustratif', () => {
    expect(src).not.toContain('the longitudinal chart below are illustrative');
  });

  it('DemoNotice distingue correctement sparklines illustratives et trajectory réelle', () => {
    expect(src).toMatch(/sparkline.*illustrative|illustrative.*sparkline/i);
    expect(src).toMatch(/trajectory.*real|training.*backend|history.*backend/i);
  });
});
