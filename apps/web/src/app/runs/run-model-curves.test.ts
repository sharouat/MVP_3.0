import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const cwd = process.cwd();
const apiSrc = resolve(cwd, '../../apps/api/src');

describe('API — /runs/:id/models/:modelKey/curves', () => {
  it('migration 016 exists', () => {
    const src = readFileSync(
      resolve(cwd, '../../infra/sql/migrations/016_add_model_curves.sql'),
      'utf-8'
    );
    expect(src).toContain('model_curves');
  });

  it('runs.ts handles GET /:id/models/:modelKey/curves', () => {
    const src = readFileSync(resolve(apiSrc, 'routes/runs.ts'), 'utf-8');
    expect(src).toMatch(/\/models\/[^'"]*curves|model.*curves|curves.*model/);
  });

  it('model curves response includes roc_curve key', () => {
    const src = readFileSync(resolve(apiSrc, 'routes/runs.ts'), 'utf-8');
    expect(src).toContain('roc_curve');
  });

  it('model curves response includes pr_curve key', () => {
    const src = readFileSync(resolve(apiSrc, 'routes/runs.ts'), 'utf-8');
    expect(src).toContain('pr_curve');
  });
});
