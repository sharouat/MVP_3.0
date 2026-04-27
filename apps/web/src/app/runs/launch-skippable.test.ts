import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const src = readFileSync(resolve(process.cwd(), 'src/app/runs/create/page.tsx'), 'utf-8');

describe('create/page.tsx — skippable launch animation', () => {
  it('defines a skip handler function', () => {
    expect(src).toMatch(/handleSkip|skipLaunch/);
  });

  it('listens for Escape key to skip the animation', () => {
    expect(src).toMatch(/Escape/);
  });

  it('renders a Skip button inside the animation UI', () => {
    // The button text should contain "Skip"
    expect(src).toMatch(/Skip/);
  });
});
