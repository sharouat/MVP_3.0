import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';
import { RUN_FORM_FIELDS } from '@aramis/shared/schemas';

function matrixPath(): string {
  const fromPackage = resolve(process.cwd(), '../../docs/ui_backend_aramis_matrix.md');
  if (existsSync(fromPackage)) return fromPackage;
  return resolve(process.cwd(), 'docs/ui_backend_aramis_matrix.md');
}

describe('UI/backend/ARAMIS matrix coverage', () => {
  it('documents every active run form field', () => {
    const path = matrixPath();
    expect(existsSync(path)).toBe(true);
    const content = readFileSync(path, 'utf-8');

    for (const field of RUN_FORM_FIELDS) {
      expect(content).toContain(`| ${field} |`);
    }
  });

  it('marks unsupported ARAMIS model backends as non-active', () => {
    const content = readFileSync(matrixPath(), 'utf-8');

    expect(content).toContain('| xgboost | unsupported |');
    expect(content).toContain('| lightgbm | unsupported |');
    expect(content).toContain('| cvStrategy | read_only |');
  });
});
