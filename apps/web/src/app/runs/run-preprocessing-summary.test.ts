import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const cwd = process.cwd();
const apiSrc = resolve(cwd, '../../apps/api/src');

describe('API — /runs/:id/preprocessing_summary', () => {
  it('migration 014 exists', () => {
    const src = readFileSync(
      resolve(cwd, '../../infra/sql/migrations/014_add_preprocessing_summary.sql'),
      'utf-8'
    );
    expect(src).toContain('preprocessing_summary');
  });

  it('runs.ts handles GET /:id/preprocessing_summary', () => {
    const src = readFileSync(resolve(apiSrc, 'routes/runs.ts'), 'utf-8');
    expect(src).toMatch(/preprocessing_summary/);
    expect(src).toMatch(/\.get\s*\(\s*['"]\/[^'"]*preprocessing_summary['"]/);
  });

  it('preprocessing_summary response includes missing_values key', () => {
    const src = readFileSync(resolve(apiSrc, 'routes/runs.ts'), 'utf-8');
    expect(src).toContain('missing_values');
  });

  it('preprocessing_summary response includes encoded_columns key', () => {
    const src = readFileSync(resolve(apiSrc, 'routes/runs.ts'), 'utf-8');
    expect(src).toContain('encoded_columns');
  });

  it('preprocessing_summary response includes scaling_params key', () => {
    const src = readFileSync(resolve(apiSrc, 'routes/runs.ts'), 'utf-8');
    expect(src).toContain('scaling_params');
  });
});
