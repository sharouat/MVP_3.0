import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

describe('polling backoff contract — runs/page.tsx ne poll pas indéfiniment en erreur', () => {
  const src = readFileSync(
    resolve(process.cwd(), 'src/app/runs/page.tsx'),
    'utf-8'
  );

  it('runs/page.tsx comptabilise les erreurs consécutives (consecutiveErrors)', () => {
    expect(src).toMatch(/consecutiveErrors/);
  });

  it('runs/page.tsx calcule un délai de backoff croissant', () => {
    // Either Math.min with exponent or a capped backoff calculation
    expect(src).toMatch(/backoff|Math\.min.*\d{4,}/s);
  });

  it("runs/page.tsx reset le compteur d'erreurs après un succès", () => {
    expect(src).toMatch(/consecutiveErrors.*=.*0|setConsecutiveErrors\(0\)/);
  });
});
