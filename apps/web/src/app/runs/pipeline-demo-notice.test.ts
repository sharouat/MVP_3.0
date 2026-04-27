import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const src = readFileSync(
  resolve(process.cwd(), 'src/app/runs/[id]/preprocessing/pipeline/page.tsx'),
  'utf-8'
);

describe('pipeline/page.tsx — DemoNotice proxy obligatoire', () => {
  it('importe le composant DemoNotice', () => {
    expect(src).toMatch(/import.*DemoNotice.*from/);
  });

  it('utilise DemoNotice avec tone="proxy"', () => {
    expect(src).toMatch(/tone\s*=\s*["']proxy["']/);
  });

  it('signale que les statuts de nœuds sont une représentation schématique', () => {
    expect(src).toMatch(/[Ss]chematic|représentation|représentation schématique|static|schematic/);
  });

  it('la page conserve le flowchart réel (nœuds définis)', () => {
    expect(src).toContain('PIPELINE_NODES');
    expect(src).toContain('FlowchartNode');
  });

  it('conserve l\'accès aux données backend (run et results toujours chargés)', () => {
    expect(src).toMatch(/api\.get.*runs\/detail/);
    expect(src).toMatch(/api\.get.*results/);
  });
});
