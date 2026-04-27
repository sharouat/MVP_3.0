import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

describe('MODEL_ICONS contract — source unique dans lib/modelIcons.ts', () => {
  const iconsSrc = readFileSync(resolve(process.cwd(), 'src/lib/modelIcons.ts'), 'utf-8');

  it('lib/modelIcons.ts contient aramis_light', () => {
    expect(iconsSrc).toContain('aramis_light');
  });

  it('lib/modelIcons.ts contient aramis_standard', () => {
    expect(iconsSrc).toContain('aramis_standard');
  });

  it('lib/modelIcons.ts contient aramis_advanced', () => {
    expect(iconsSrc).toContain('aramis_advanced');
  });

  it('lib/modelIcons.ts ne contient pas de clé morte xgboost', () => {
    expect(iconsSrc).not.toContain('xgboost');
  });

  it('config/page.tsx importe MODEL_ICONS depuis lib/modelIcons', () => {
    const src = readFileSync(resolve(process.cwd(), 'src/app/runs/[id]/config/page.tsx'), 'utf-8');
    expect(src).toMatch(/import.*MODEL_ICONS.*modelIcons/);
    expect(src).not.toMatch(/const\s+MODEL_ICONS\s*:/);
  });

  it('models/page.tsx importe MODEL_ICONS depuis lib/modelIcons', () => {
    const src = readFileSync(resolve(process.cwd(), 'src/app/runs/[id]/models/page.tsx'), 'utf-8');
    expect(src).toMatch(/import.*MODEL_ICONS.*modelIcons/);
    expect(src).not.toMatch(/const\s+MODEL_ICONS\s*:/);
  });
});
