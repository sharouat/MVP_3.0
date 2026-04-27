import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

describe('MobileNav — drawer component', () => {
  it('MobileNav.tsx exists', () => {
    expect(existsSync(resolve(process.cwd(), 'src/components/MobileNav.tsx'))).toBe(true);
  });

  it('uses native <dialog> element for the drawer', () => {
    const src = readFileSync(resolve(process.cwd(), 'src/components/MobileNav.tsx'), 'utf-8');
    expect(src).toContain('<dialog');
  });

  it('AppShell.tsx imports and mounts MobileNav', () => {
    const src = readFileSync(resolve(process.cwd(), 'src/components/AppShell.tsx'), 'utf-8');
    expect(src).toContain('MobileNav');
  });
});
