import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const src = readFileSync(resolve(process.cwd(), 'src/app/runs/create/page.tsx'), 'utf-8');

describe('create/page.tsx — pas de métriques système fictives', () => {
  it('ne contient pas la latence fictive "14ms"', () => {
    expect(src).not.toContain('14ms');
  });

  it('ne contient pas "ARAMIS-V4" (identifiant moteur fictif)', () => {
    expect(src).not.toContain('ARAMIS-V4');
  });

  it('ne contient pas "2.4 GB" (mémoire fictive)', () => {
    expect(src).not.toContain('2.4 GB');
  });

  it('ne contient pas le bloc "Memory Load" hardcodé', () => {
    expect(src).not.toContain('Memory Load');
  });

  it('ne contient pas le bloc "Compute Core" hardcodé', () => {
    expect(src).not.toContain('Compute Core');
  });
});
