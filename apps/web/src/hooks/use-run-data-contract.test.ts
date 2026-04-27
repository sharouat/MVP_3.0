import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const cwd = process.cwd();

describe('useRunData — hook centralisé fetchData', () => {
  it('src/hooks/useRunData.ts existe', () => {
    expect(existsSync(resolve(cwd, 'src/hooks/useRunData.ts'))).toBe(true);
  });

  it('exporte une fonction useRunData', () => {
    const src = readFileSync(resolve(cwd, 'src/hooks/useRunData.ts'), 'utf-8');
    expect(src).toMatch(/export\s+(function|const)\s+useRunData/);
  });

  it('fetch /runs/detail/:id pour le run', () => {
    const src = readFileSync(resolve(cwd, 'src/hooks/useRunData.ts'), 'utf-8');
    expect(src).toMatch(/\/runs\/detail\//);
  });

  it('fetch /runs/:id/results pour les résultats', () => {
    const src = readFileSync(resolve(cwd, 'src/hooks/useRunData.ts'), 'utf-8');
    expect(src).toMatch(/\/results/);
  });

  it('retourne run, results, isLoading, error et refetch', () => {
    const src = readFileSync(resolve(cwd, 'src/hooks/useRunData.ts'), 'utf-8');
    expect(src).toMatch(/\brun\b/);
    expect(src).toMatch(/\bresults\b/);
    expect(src).toMatch(/\bisLoading\b/);
    expect(src).toMatch(/\berror\b/);
    expect(src).toMatch(/refetch|fetchData/);
  });
});
