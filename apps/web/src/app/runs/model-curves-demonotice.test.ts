import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const src = readFileSync(
  resolve(process.cwd(), 'src/app/runs/[id]/models/[modelId]/page.tsx'),
  'utf-8'
);

describe('models/[modelId]/page.tsx — DemoNotice accuracy pour les curves', () => {
  it('le DemoNotice principal ne prétend pas que les evaluation curves sont illustratives', () => {
    expect(src).not.toContain(
      'Evaluation curves and hyperparameter blocks on this page are illustrative'
    );
  });

  it('le DemoNotice principal mentionne que les hyperparamètres ne sont pas du backend', () => {
    expect(src).toMatch(/[Hh]yperparameter.*not.*backend|[Hh]yperparameter.*illustrative|[Hh]yperparameter.*not.*API/i);
  });

  it('le DemoNotice principal mentionne que les curves proviennent du backend', () => {
    expect(src).toMatch(/curve.*backend|ROC.*backend|backend.*curve/i);
  });

  it('au moins un tone="proxy" est présent pour le fallback absence de courbes', () => {
    const matches = [...src.matchAll(/tone=["']proxy["']/g)];
    expect(matches.length).toBeGreaterThanOrEqual(1);
  });
});
