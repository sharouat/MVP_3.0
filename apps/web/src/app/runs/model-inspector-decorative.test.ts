import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const src = readFileSync(
  resolve(process.cwd(), 'src/app/runs/[id]/models/[modelId]/page.tsx'),
  'utf-8'
);

describe('model inspector — courbes ROC/PR branchées sur backend (non décoratives)', () => {
  it('ROC Curve est conditionnelle sur des données backend réelles (curves?.roc_curve)', () => {
    // La section ROC Curve est présente mais conditionnelle — pas hardcodée
    expect(src).toContain('ROC Curve');
    expect(src).toMatch(/curves\?\.roc_curve|curves&&.*roc_curve/);
  });

  it('PR Curve est conditionnelle sur des données backend réelles (curves?.pr_curve)', () => {
    expect(src).toMatch(/Precision|pr_curve/);
    expect(src).toMatch(/curves\?\.pr_curve|curves&&.*pr_curve/);
  });

  it('appelle l\'endpoint /models/:key/curves', () => {
    expect(src).toMatch(/\/curves|models.*curves/);
    expect(src).toMatch(/\.catch\s*\(/);
  });

  it('MetricCard ne possède pas de prop sparkColor (décoratif supprimé)', () => {
    expect(src).not.toContain('sparkColor');
  });

  it('affiche un DemoNotice proxy si les courbes sont absentes (pas un crash silencieux)', () => {
    expect(src).toMatch(/DemoNotice.*tone.*proxy|tone.*proxy.*DemoNotice/s);
  });
});
