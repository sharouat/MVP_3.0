import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const cwd = process.cwd();
const prepSrc = readFileSync(resolve(cwd, 'src/app/runs/[id]/preprocessing/page.tsx'), 'utf-8');
const analyticsSrc = readFileSync(resolve(cwd, 'src/app/runs/[id]/analytics/page.tsx'), 'utf-8');
const modelSrc = readFileSync(resolve(cwd, 'src/app/runs/[id]/models/[modelId]/page.tsx'), 'utf-8');

// ── preprocessing/page.tsx ────────────────────────────────────────────────────
describe('preprocessing/page.tsx — branché sur /preprocessing_summary', () => {
  it('appelle l\'endpoint /preprocessing_summary', () => {
    expect(prepSrc).toContain('preprocessing_summary');
  });

  it('stocke les données dans un état React (prepSummary ou équivalent)', () => {
    expect(prepSrc).toMatch(/prepSummary|preprocessing_summary.*useState|setSummary/);
  });

  it('affiche encoded_columns ou son count', () => {
    expect(prepSrc).toMatch(/encoded_columns|encodedColumns/);
  });

  it('affiche missing_values ou son count', () => {
    expect(prepSrc).toMatch(/missing_values|missingValues|missingCount/);
  });

  it('utilise .catch ou optionalité pour rester robuste si endpoint vide', () => {
    expect(prepSrc).toMatch(/\.catch\s*\(|catch\s*\(|\?\?|prepSummary\s*\?/);
  });
});

describe('preprocessing/page.tsx — nTrain et topFeatures câblés depuis /results', () => {
  it('nTrain n\'est pas hardcodé à null — dérivé de results.n_train', () => {
    expect(prepSrc).not.toContain('const nTrain: number | null = null');
    expect(prepSrc).toMatch(/n_train|nTrain.*results|results.*n_train/);
  });

  it('topFeatures n\'est pas hardcodé à un tableau vide — dérivé de results.top_features', () => {
    expect(prepSrc).not.toMatch(/const topFeatures[^=]+=\s*\[\s*\]/);
    expect(prepSrc).toMatch(/top_features|results\.top_features/);
  });

  it('la page fetch l\'endpoint /results en parallèle', () => {
    expect(prepSrc).toMatch(/\/runs\/.*\/results|`\/runs\/\$\{runId\}\/results`/);
  });

  it('results est stocké dans un état React (useState)', () => {
    expect(prepSrc).toMatch(/setResults|results.*useState/);
  });
});

// ── analytics/page.tsx ────────────────────────────────────────────────────────
describe('analytics/page.tsx — branché sur /training_history', () => {
  it('appelle l\'endpoint /training_history', () => {
    expect(analyticsSrc).toContain('training_history');
  });

  it('stocke les données dans un état React (trainingHistory ou équivalent)', () => {
    expect(analyticsSrc).toMatch(/trainingHistory|training_history.*useState|setHistory/);
  });

  it('itère ou affiche les entrées de training history', () => {
    expect(analyticsSrc).toMatch(/trainingHistory\.map|trainingHistory\.length|history\.map/);
  });

  it('gère le cas "pas de données" (length === 0 ou null)', () => {
    expect(analyticsSrc).toMatch(/trainingHistory\.length\s*===?\s*0|trainingHistory\.length\s*>\s*0|!trainingHistory/);
  });

  it('utilise .catch pour rester robuste', () => {
    expect(analyticsSrc).toMatch(/\.catch\s*\(/);
  });
});

// ── models/[modelId]/page.tsx ─────────────────────────────────────────────────
describe('models/[modelId]/page.tsx — branché sur /models/:key/curves', () => {
  it('appelle l\'endpoint /models/:key/curves (ou /curves)', () => {
    expect(modelSrc).toMatch(/\/curves|models.*curves|curves.*models/);
  });

  it('stocke les données dans un état React (curves ou équivalent)', () => {
    expect(modelSrc).toMatch(/curves.*useState|setCurves|const.*curves/);
  });

  it('affiche roc_curve conditionnellement', () => {
    expect(modelSrc).toMatch(/roc_curve|rocCurve|RocCurve/);
  });

  it('affiche pr_curve conditionnellement', () => {
    expect(modelSrc).toMatch(/pr_curve|prCurve|PrCurve/);
  });

  it('gère le cas "pas de courbes" avec un fallback (DemoNotice ou message)', () => {
    expect(modelSrc).toMatch(/DemoNotice|curves.*null|!curves|curves\s*\?/);
  });

  it('utilise .catch pour rester robuste', () => {
    expect(modelSrc).toMatch(/\.catch\s*\(/);
  });
});
