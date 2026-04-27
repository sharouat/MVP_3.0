import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const src = readFileSync(resolve(process.cwd(), 'src/app/page.tsx'), 'utf-8');
const lines = src.split('\n').length;

describe('app/page.tsx — splash minimal (outil interne)', () => {
  it('ne contient plus de section marketing "Data Factory"', () => {
    expect(src).not.toContain('Data Factory');
  });

  it('ne contient plus de section marketing "AutoML Wizard"', () => {
    expect(src).not.toContain('AutoML Wizard');
  });

  it('ne contient plus de footer avec colonnes Platform / Resources / Company', () => {
    expect(src).not.toContain('Company');
    expect(src).not.toContain('Resources');
  });

  it('contient un lien vers /login pour les anonymes', () => {
    expect(src).toMatch(/href=["']\/login["']/);
  });

  it('a moins de 120 lignes — pas de re-bloat marketing', () => {
    expect(lines).toBeLessThan(120);
  });
});
