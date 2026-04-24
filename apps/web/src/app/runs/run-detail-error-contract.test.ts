import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

function appFile(path: string): string {
  return readFileSync(resolve(process.cwd(), path), 'utf-8');
}

describe('run detail failure diagnostics contract', () => {
  it('renders backend error diagnostics instead of a generic failure-only banner', () => {
    const content = appFile('src/app/runs/[id]/page.tsx');

    expect(content).toContain('run.errorMessage');
    expect(content).toContain('run.errorCode');
    expect(content).toContain('Error Code');
  });
});
