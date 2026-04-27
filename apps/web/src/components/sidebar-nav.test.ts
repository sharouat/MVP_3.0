import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const src = readFileSync(resolve(process.cwd(), 'src/components/Sidebar.tsx'), 'utf-8');

describe('Sidebar nav items', () => {
  it('does not contain an AutoML Wizard navigation item', () => {
    expect(src).not.toContain('AutoML Wizard');
  });

  it('does not define a NAV_ITEMS entry with href /runs/create', () => {
    const navItemsBlock = src.slice(
      src.indexOf('const NAV_ITEMS'),
      src.indexOf('];', src.indexOf('const NAV_ITEMS')) + 2
    );
    // href: '/runs/create' would be an entry targeting the route;
    // references inside isActive functions (negative guards) are allowed
    expect(navItemsBlock).not.toMatch(/href:\s*['"]\/runs\/create['"]/);
  });
});
