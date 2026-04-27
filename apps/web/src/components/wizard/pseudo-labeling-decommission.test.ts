import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const expertSrc = readFileSync(
  resolve(process.cwd(), 'src/components/wizard/ExpertPanel.tsx'),
  'utf-8'
);
const contractSrc = readFileSync(
  resolve(process.cwd(), 'src/components/wizard/run-form-contract.ts'),
  'utf-8'
);
const formSrc = readFileSync(
  resolve(process.cwd(), 'src/components/RunForm.tsx'),
  'utf-8'
);

describe('enable_pseudo_labeling — décommission officielle', () => {
  it('ExpertPanel ne rend plus le checkbox enable_pseudo_labeling actif', () => {
    // Le champ ne doit plus être un input checkbox opérationnel
    expect(expertSrc).not.toMatch(/type="checkbox"[\s\S]*?enable_pseudo_labeling/);
  });

  it('run-form-contract.ts ne déclare plus enable_pseudo_labeling comme champ actif', () => {
    expect(contractSrc).not.toMatch(/enable_pseudo_labeling\s*\?\s*:\s*boolean/);
  });

  it('RunForm ne transmet plus enable_pseudo_labeling au payload API', () => {
    expect(formSrc).not.toMatch(/enable_pseudo_labeling/);
  });
});
