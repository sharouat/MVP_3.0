import { RADIUS } from './design-tokens';
import { describe, expect, it } from 'vitest';

describe('RADIUS tokens', () => {
  it('md and lg have distinct values', () => {
    expect(RADIUS.md).not.toBe(RADIUS.lg);
  });

  it('lg is semantically larger than md', () => {
    const toNum = (s: string) => parseFloat(s);
    expect(toNum(RADIUS.lg)).toBeGreaterThan(toNum(RADIUS.md));
  });
});
