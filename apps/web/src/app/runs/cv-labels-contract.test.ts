import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const src = readFileSync(
  resolve(process.cwd(), 'src/app/runs/[id]/config/page.tsx'),
  'utf-8'
);

const cvBlock = src.slice(
  src.indexOf('const CV_LABELS'),
  src.indexOf('};', src.indexOf('const CV_LABELS')) + 2
);

describe('CV_LABELS contract', () => {
  it('contains an entry for the "automatic" CV strategy', () => {
    expect(cvBlock).toContain('automatic:');
  });

  it('maps automatic to a meaningful icon (not "help")', () => {
    expect(cvBlock).toMatch(/automatic:\s*\{[^}]*icon:\s*'(?!help)[a-z_]+'/);
  });
});
