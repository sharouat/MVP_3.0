import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const src = readFileSync(
  resolve(process.cwd(), 'src/app/runs/[id]/page.tsx'),
  'utf-8'
);

describe('run detail — chip row visibility', () => {
  it('hides the surface-links chip row when activeTab is overview', () => {
    // Anchor on the chip container's aria-label to target the correct block
    const anchor = 'aria-label="Run surface links"';
    const anchorIdx = src.indexOf(anchor);
    // Walk back to find the opening condition for this block
    const condStart = src.lastIndexOf('{', anchorIdx);
    const chipBlock = src.slice(condStart - 80, anchorIdx);
    expect(chipBlock).toMatch(/activeTab\s*!==?\s*['"]overview['"]/);
  });
});
