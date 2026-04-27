import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

describe('aria-busy contract — boutons critiques accessibles pendant le chargement', () => {
  it('RunSummaryPanel Launch button a aria-busy lié à isLaunching', () => {
    const src = readFileSync(
      resolve(process.cwd(), 'src/components/RunSummaryPanel.tsx'),
      'utf-8'
    );
    expect(src).toMatch(/aria-busy=\{isLaunching\}/);
  });

  it('RunSummaryPanel Back/Modify button a aria-busy lié à isLaunching', () => {
    const src = readFileSync(
      resolve(process.cwd(), 'src/components/RunSummaryPanel.tsx'),
      'utf-8'
    );
    // Both buttons should be marked busy during launch
    const matches = src.match(/aria-busy=\{isLaunching\}/g);
    expect(matches).not.toBeNull();
    expect(matches!.length).toBeGreaterThanOrEqual(2);
  });
});
