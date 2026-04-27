import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const src = readFileSync(
  resolve(process.cwd(), 'src/app/login/page.tsx'),
  'utf-8'
);

describe('login page — email placeholder', () => {
  it('placeholder matches the demo account email', () => {
    expect(src).toContain('placeholder="demo@aramis.ai"');
  });

  it('does not use the legacy architect@aramis.ai placeholder', () => {
    expect(src).not.toContain('architect@aramis.ai');
  });
});
