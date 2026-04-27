import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const src = readFileSync(
  resolve(process.cwd(), 'src/app/runs/[id]/preprocessing/page.tsx'),
  'utf-8'
);

describe('preprocessing/page.tsx — Results fetch wired', () => {
  it('fetches the /results endpoint to get nTrain and topFeatures', () => {
    expect(src).toMatch(/\/runs\/\$\{runId\}\/results/);
  });

  it('imports the Results type from api/client', () => {
    expect(src).toMatch(/import.*\bResults\b.*from.*api\/client/);
  });

  it('derives nTrain from results.n_train (not hardcoded null)', () => {
    expect(src).not.toContain('const nTrain: number | null = null');
    expect(src).toMatch(/n_train/);
  });

  it('derives topFeatures from results.top_features (not hardcoded empty array)', () => {
    expect(src).not.toMatch(/const topFeatures[^=]+=\s*\[\s*\]/);
    expect(src).toMatch(/top_features/);
  });
});
