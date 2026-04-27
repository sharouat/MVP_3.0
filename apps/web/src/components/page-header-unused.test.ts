import { existsSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

describe('PageHeader — dead component removal', () => {
  it('PageHeader.tsx has been deleted from the codebase', () => {
    const filePath = resolve(process.cwd(), 'src/components/PageHeader.tsx');
    expect(existsSync(filePath)).toBe(false);
  });
});
