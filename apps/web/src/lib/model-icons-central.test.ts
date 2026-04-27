import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const cwd = process.cwd();

describe('MODEL_ICONS — source unique dans lib/modelIcons.ts', () => {
  it('src/lib/modelIcons.ts existe', () => {
    expect(existsSync(resolve(cwd, 'src/lib/modelIcons.ts'))).toBe(true);
  });

  it('exporte MODEL_ICONS avec les 3 profils ARAMIS', () => {
    const src = readFileSync(resolve(cwd, 'src/lib/modelIcons.ts'), 'utf-8');
    expect(src).toMatch(/export.*MODEL_ICONS/);
    expect(src).toContain('aramis_light');
    expect(src).toContain('aramis_standard');
    expect(src).toContain('aramis_advanced');
  });

  it('config/page.tsx n\'a plus de définition locale "const MODEL_ICONS"', () => {
    const src = readFileSync(resolve(cwd, 'src/app/runs/[id]/config/page.tsx'), 'utf-8');
    expect(src).not.toMatch(/const\s+MODEL_ICONS\s*:/);
  });

  it('models/page.tsx n\'a plus de définition locale "const MODEL_ICONS"', () => {
    const src = readFileSync(resolve(cwd, 'src/app/runs/[id]/models/page.tsx'), 'utf-8');
    expect(src).not.toMatch(/const\s+MODEL_ICONS\s*:/);
  });
});
