import { describe, expect, it } from 'vitest';
import { parseCsvPreview } from './run-form-utils';

describe('parseCsvPreview', () => {
  it('keeps quoted commas in the same cell', () => {
    const csv = [
      'target,description',
      '1,"alpha, beta"',
      '0,"gamma, delta"',
    ].join('\n');

    const parsed = parseCsvPreview(csv);

    expect(parsed.columns).toEqual(['target', 'description']);
    expect(parsed.rows).toEqual([
      ['1', 'alpha, beta'],
      ['0', 'gamma, delta'],
    ]);
  });

  it('unescapes doubled quotes in quoted cells', () => {
    const csv = [
      'target,comment',
      '1,"say ""hello"""',
    ].join('\n');

    const parsed = parseCsvPreview(csv);

    expect(parsed.rows).toEqual([['1', 'say "hello"']]);
  });
});
