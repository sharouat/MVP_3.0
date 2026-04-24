import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

function appFile(path: string): string {
  return readFileSync(resolve(process.cwd(), path), 'utf-8');
}

describe('auth guard centralization contract', () => {
  it('keeps login redirects out of protected app pages', () => {
    const protectedPages = [
      'src/app/runs/create/page.tsx',
      'src/app/runs/page.tsx',
      'src/app/runs/[id]/accuracy/page.tsx',
      'src/app/runs/[id]/champion/page.tsx',
      'src/app/runs/[id]/config/page.tsx',
      'src/app/runs/[id]/features/page.tsx',
      'src/app/runs/[id]/features/[featureId]/page.tsx',
      'src/app/runs/[id]/features/engineering/page.tsx',
      'src/app/runs/[id]/features/matrix/page.tsx',
      'src/app/runs/[id]/models/page.tsx',
      'src/app/runs/[id]/models/[modelId]/page.tsx',
      'src/app/runs/[id]/performance/page.tsx',
      'src/app/runs/[id]/preprocessing/page.tsx',
      'src/app/runs/[id]/preprocessing/pipeline/page.tsx',
      'src/app/runs/[id]/analytics/page.tsx',
      'src/app/datasets/page.tsx',
      'src/app/datasets/upload/page.tsx',
      'src/app/datasets/[id]/page.tsx',
      'src/app/settings/page.tsx',
      'src/app/monitoring/page.tsx',
    ];

    for (const page of protectedPages) {
      expect(appFile(page)).not.toMatch(/router\.(push|replace)\(\s*`\/login/);
    }
  });

  it('uses the shared auth decision helper in AppShell', () => {
    const content = appFile('src/components/AppShell.tsx');

    expect(content).toContain('getAuthGuardDecision');
  });

  it('blocks create-run mutations when auth is degraded', () => {
    const content = appFile('src/app/runs/create/page.tsx');

    expect(content).toContain('mutationAllowedForAuthState');
  });
});
