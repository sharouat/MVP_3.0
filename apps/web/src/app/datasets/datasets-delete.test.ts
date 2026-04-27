import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

describe('datasets — delete functionality', () => {
  it('datasets/page.tsx imports ConfirmDialog', () => {
    const src = readFileSync(resolve(process.cwd(), 'src/app/datasets/page.tsx'), 'utf-8');
    expect(src).toContain('ConfirmDialog');
  });

  it('datasets/page.tsx calls api.delete for a dataset', () => {
    const src = readFileSync(resolve(process.cwd(), 'src/app/datasets/page.tsx'), 'utf-8');
    expect(src).toMatch(/api\.delete\s*\(`\/datasets\//);
  });

  it('datasets/page.tsx renders a delete action button', () => {
    const src = readFileSync(resolve(process.cwd(), 'src/app/datasets/page.tsx'), 'utf-8');
    expect(src).toContain('delete_forever');
    expect(src).toContain('setDeletingDatasetId');
  });

  it('API routes/datasets.ts handles DELETE /:id', () => {
    const src = readFileSync(
      resolve(process.cwd(), '../../apps/api/src/routes/datasets.ts'),
      'utf-8'
    );
    expect(src).toMatch(/\.delete\s*\(\s*['"]\/:id['"]/);
  });
});
