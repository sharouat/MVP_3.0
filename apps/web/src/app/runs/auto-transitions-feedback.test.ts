import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const src = readFileSync(resolve(process.cwd(), 'src/app/runs/page.tsx'), 'utf-8');

describe('runs/page.tsx — automatic transition feedback', () => {
  it('sort-reset effect calls toast when resetting sortBy to created', () => {
    // Locate the sort-reset useEffect block
    const effectStart = src.indexOf("if (sortBy === 'score' && !scoreSortComparable)");
    expect(effectStart).toBeGreaterThan(-1);
    const effectSlice = src.slice(effectStart, effectStart + 300);
    expect(effectSlice).toContain('toast');
  });

  it('fetchRuns detects COMPLETED status transitions and fires toast', () => {
    // The setRuns updater should contain COMPLETED detection logic
    expect(src).toMatch(/COMPLETED.*toast|toast.*COMPLETED/s);
  });
});
