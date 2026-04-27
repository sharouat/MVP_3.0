import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const src = readFileSync(
  resolve(process.cwd(), 'src/app/runs/[id]/models/[modelId]/page.tsx'),
  'utf-8'
);

describe('model detail — metric label', () => {
  it('does not hardcode the string "AUC:" as a literal', () => {
    expect(src).not.toMatch(/>AUC:\s*\{/);
    expect(src).not.toMatch(/`AUC:\s*\$\{/);
  });

  it('ROC Curve section is backend-connected (not decorative hardcode)', () => {
    // ROC Curve was removed as decorative in Sprint 2, then restored in Sprint 3
    // as a real backend endpoint (/models/:key/curves). It must be conditional.
    if (src.includes('ROC Curve')) {
      // If present, must be conditional on real data
      expect(src).toMatch(/curves\?\.roc_curve|curves\s*&&/);
    }
  });
});
