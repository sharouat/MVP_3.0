import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

function pageContent(relativePath: string): string {
  return readFileSync(resolve(process.cwd(), relativePath), 'utf-8');
}

describe('deep-dive DTO contract', () => {
  it('loads dedicated DTO endpoints instead of generic Results payloads', () => {
    const pages = [
      { path: 'src/app/runs/[id]/accuracy/page.tsx', endpoint: '/view/accuracy' },
      { path: 'src/app/runs/[id]/champion/page.tsx', endpoint: '/view/champion' },
      { path: 'src/app/runs/[id]/performance/page.tsx', endpoint: '/view/performance' },
    ];

    for (const page of pages) {
      const content = pageContent(page.path);

      expect(content).toContain(page.endpoint);
      expect(content).not.toContain('api.get<Results>');
      expect(content).not.toContain('/results');
    }
  });
});
