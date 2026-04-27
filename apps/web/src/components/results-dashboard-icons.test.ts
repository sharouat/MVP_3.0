import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const src = readFileSync(
  resolve(process.cwd(), 'src/components/ResultsDashboard.tsx'),
  'utf-8'
);

describe('ResultsDashboard — no raw Unicode icon characters', () => {
  it('does not contain the Unicode star ★', () => {
    expect(src).not.toContain('★');
  });

  it('does not contain the Unicode warning ⚠', () => {
    expect(src).not.toContain('⚠');
  });

  it('does not contain the Unicode up triangle ▲', () => {
    expect(src).not.toContain('▲');
  });

  it('does not contain the Unicode down triangle ▼', () => {
    expect(src).not.toContain('▼');
  });
});
