import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const cwd = process.cwd();
const read = (rel: string) => readFileSync(resolve(cwd, rel), 'utf-8');

describe('Expert mode — ExpertPanel component', () => {
  it('ExpertPanel.tsx exists in src/components/wizard/', () => {
    const src = read('src/components/wizard/ExpertPanel.tsx');
    expect(src.length).toBeGreaterThan(0);
  });

  it('ExpertPanel.tsx has a collapsible toggle (button or details)', () => {
    const src = read('src/components/wizard/ExpertPanel.tsx');
    expect(src).toMatch(/(<button|<details|showExpert|open\s*=)/);
  });

  it('ExpertPanel.tsx renders a seed input', () => {
    const src = read('src/components/wizard/ExpertPanel.tsx');
    expect(src).toContain('seed');
  });

  it('ExpertPanel.tsx renders a time_budget_minutes input', () => {
    const src = read('src/components/wizard/ExpertPanel.tsx');
    expect(src).toContain('time_budget_minutes');
  });

  it('ExpertPanel.tsx renders an enable_ensemble toggle', () => {
    const src = read('src/components/wizard/ExpertPanel.tsx');
    expect(src).toContain('enable_ensemble');
  });

  it('ExpertPanel.tsx affiche le champ pseudo-labeling comme non-implémenté (disabled)', () => {
    const src = read('src/components/wizard/ExpertPanel.tsx');
    // Le champ est désactivé officiellement — doit être visible mais inopérant
    expect(src).toMatch(/not yet implemented|disabled/);
    expect(src).toMatch(/Pseudo-Labeling/);
  });

  it('ExpertPanel.tsx renders an n_folds input', () => {
    const src = read('src/components/wizard/ExpertPanel.tsx');
    expect(src).toContain('n_folds');
  });
});

describe('Expert mode — integration with wizard', () => {
  it('run-form-contract.ts includes expert fields in RunFormDraftData', () => {
    const src = read('src/components/wizard/run-form-contract.ts');
    expect(src).toContain('seed');
    expect(src).toContain('time_budget_minutes');
    expect(src).toContain('enable_ensemble');
  });

  it('ModelsStep.tsx imports ExpertPanel', () => {
    const src = read('src/components/wizard/ModelsStep.tsx');
    expect(src).toContain('ExpertPanel');
  });

  it('RunForm.tsx passes expert fields in the submit payload', () => {
    const src = read('src/components/RunForm.tsx');
    expect(src).toMatch(/seed|time_budget_minutes|enable_ensemble/);
  });
});
