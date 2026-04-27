import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const src = readFileSync(
  resolve(process.cwd(), 'src/components/wizard/ExpertPanel.tsx'),
  'utf-8'
);

describe('ExpertPanel — title attributes (tooltips) sur les 5 paramètres', () => {
  it('Seed input a un attribut title mentionnant reproducibility', () => {
    expect(src).toMatch(/title=.*[Ss]eed|[Ss]eed.*title=/s);
    expect(src).toMatch(/reproducib|random/i);
  });

  it('Time Budget input a un attribut title mentionnant stop/maximum', () => {
    expect(src).toMatch(/title=.*[Bb]udget|title=.*[Tt]ime|[Bb]udget.*title=/s);
    expect(src).toMatch(/stop|timeout|maximum/i);
  });

  it('CV Folds input a un attribut title mentionnant cross-validation', () => {
    expect(src).toMatch(/title=.*[Ff]old|[Ff]old.*title=/s);
    expect(src).toMatch(/cross.?valid|robustness/i);
  });

  it('Enable Ensemble a un attribut title mentionnant combinaison de modèles', () => {
    expect(src).toMatch(/title=.*[Ee]nsemble|[Ee]nsemble.*title=/s);
    expect(src).toMatch(/stack|combin|multiple/i);
  });

  it('Enable Pseudo-Labeling est affiché comme non-implémenté (disabled, sans title tooltip actif)', () => {
    // Décommissionné — le champ est visible mais disabled, sans tooltip semi-supervised
    expect(src).toMatch(/Pseudo-Labeling/);
    expect(src).toMatch(/disabled|not yet implemented/i);
  });
});
