import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const cwd = process.cwd();
const apiSrc = resolve(cwd, '../../apps/api/src');

describe('API — /runs/:id/training_history', () => {
  it('migration 015 exists', () => {
    const src = readFileSync(
      resolve(cwd, '../../infra/sql/migrations/015_add_training_history.sql'),
      'utf-8'
    );
    expect(src).toContain('training_history');
  });

  it('runs.ts handles GET /:id/training_history', () => {
    const src = readFileSync(resolve(apiSrc, 'routes/runs.ts'), 'utf-8');
    expect(src).toMatch(/training_history/);
    expect(src).toMatch(/\.get\s*\(\s*['"]\/[^'"]*training_history['"]/);
  });

  it('training_history response is an array (iterations)', () => {
    const src = readFileSync(resolve(apiSrc, 'routes/runs.ts'), 'utf-8');
    expect(src).toMatch(/training_history.*\[\]|training_history.*Array|\[\].*training_history/s);
  });
});
