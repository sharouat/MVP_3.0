import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const src = readFileSync(resolve(process.cwd(), 'src/app/runs/page.tsx'), 'utf-8');

describe('runs/page.tsx — RunKPIs above error conditional', () => {
  it('RunKPIs is rendered before the error conditional block', () => {
    const kpiIdx = src.indexOf('<RunKPIs');
    const errorCondIdx = src.indexOf('{error ?');
    expect(kpiIdx).toBeGreaterThan(-1);
    expect(errorCondIdx).toBeGreaterThan(-1);
    // KPIs must appear before {error ?
    expect(kpiIdx).toBeLessThan(errorCondIdx);
  });
});
