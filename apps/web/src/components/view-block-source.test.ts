import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const cwd = process.cwd();
const read = (rel: string) => readFileSync(resolve(cwd, rel), 'utf-8');

describe('ViewBlockSource component', () => {
  it('ViewBlockSource.tsx exists in src/components/', () => {
    const src = read('src/components/ViewBlockSource.tsx');
    expect(src.length).toBeGreaterThan(0);
  });

  it('ViewBlockSource.tsx has a toggle button', () => {
    const src = read('src/components/ViewBlockSource.tsx');
    expect(src).toContain('<button');
  });

  it('ViewBlockSource.tsx renders a pre/code block for raw data', () => {
    const src = read('src/components/ViewBlockSource.tsx');
    expect(src).toMatch(/<pre|JSON\.stringify/);
  });
});

describe('ViewBlockSource — deep-dive page integration', () => {
  it('models/page.tsx imports ViewBlockSource', () => {
    const src = read('src/app/runs/[id]/models/page.tsx');
    expect(src).toContain('ViewBlockSource');
  });

  it('models/[modelId]/page.tsx imports ViewBlockSource', () => {
    const src = read('src/app/runs/[id]/models/[modelId]/page.tsx');
    expect(src).toContain('ViewBlockSource');
  });

  it('features/page.tsx imports ViewBlockSource', () => {
    const src = read('src/app/runs/[id]/features/page.tsx');
    expect(src).toContain('ViewBlockSource');
  });

  it('preprocessing/page.tsx imports ViewBlockSource', () => {
    const src = read('src/app/runs/[id]/preprocessing/page.tsx');
    expect(src).toContain('ViewBlockSource');
  });
});
