import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

describe('design system — warning token', () => {
  it('design-tokens.ts exports a warning color', () => {
    const src = readFileSync(resolve(process.cwd(), 'src/lib/design-tokens.ts'), 'utf-8');
    expect(src).toContain('warning');
  });

  it('DemoNotice.tsx does not use Tailwind yellow-400', () => {
    const src = readFileSync(resolve(process.cwd(), 'src/components/DemoNotice.tsx'), 'utf-8');
    expect(src).not.toContain('yellow-400');
  });

  it('monitoring/page.tsx does not use Tailwind yellow-400', () => {
    const src = readFileSync(resolve(process.cwd(), 'src/app/monitoring/page.tsx'), 'utf-8');
    expect(src).not.toContain('yellow-400');
  });
});
