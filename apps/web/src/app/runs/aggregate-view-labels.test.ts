import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const cwd = process.cwd();
const read = (rel: string) => readFileSync(resolve(cwd, rel), 'utf-8');

const AGGREGATE_MARKER = /Aggregate view|aggregate.*\/results|derived.*\/results/i;

describe('Sous-pages aggregate — étiquetage explicite "Aggregate view"', () => {
  it('models/page.tsx porte un label Aggregate view', () => {
    expect(read('src/app/runs/[id]/models/page.tsx')).toMatch(AGGREGATE_MARKER);
  });

  it('features/page.tsx porte un label Aggregate view', () => {
    expect(read('src/app/runs/[id]/features/page.tsx')).toMatch(AGGREGATE_MARKER);
  });

  it('features/engineering/page.tsx porte un label Aggregate view', () => {
    expect(read('src/app/runs/[id]/features/engineering/page.tsx')).toMatch(AGGREGATE_MARKER);
  });

  it('features/matrix/page.tsx porte un label Aggregate view', () => {
    expect(read('src/app/runs/[id]/features/matrix/page.tsx')).toMatch(AGGREGATE_MARKER);
  });

  it('analytics/page.tsx porte un label Aggregate view', () => {
    expect(read('src/app/runs/[id]/analytics/page.tsx')).toMatch(AGGREGATE_MARKER);
  });
});
