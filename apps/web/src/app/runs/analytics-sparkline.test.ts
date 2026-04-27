import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const src = readFileSync(
  resolve(process.cwd(), 'src/app/runs/[id]/analytics/page.tsx'),
  'utf-8'
);

describe('analytics sparkline — Tailwind purge safety', () => {
  it('does not use dynamic bg-${...} class interpolation for sparkline bars', () => {
    expect(src).not.toMatch(/className=\{`bg-\$\{/);
  });

  it('sets bar background via inline style, not className', () => {
    const sparklineSection = src.slice(
      src.indexOf('sparkHeights.map'),
      src.indexOf('</div>', src.indexOf('sparkHeights.map')) + 6
    );
    expect(sparklineSection).toContain('backgroundColor');
  });
});
