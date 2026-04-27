import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const src = readFileSync(resolve(process.cwd(), 'src/app/runs/create/page.tsx'), 'utf-8');

describe('create/page.tsx — navigation pilotée par SSE (premier event)', () => {
  it('utilise api.sse() après la création du run', () => {
    expect(src).toMatch(/api\.sse\s*\(/);
  });

  it('ouvre la connexion SSE sur /runs/:id/updates', () => {
    expect(src).toMatch(/\/runs\/.*\/updates|\/updates.*runId/);
  });

  it('ferme proprement la connexion EventSource (.close())', () => {
    expect(src).toMatch(/\.close\(\)/);
  });

  it('navigue sur réception du premier event SSE (.onmessage)', () => {
    expect(src).toMatch(/\.onmessage/);
  });

  it('a un fallback setTimeout en cas de non-réponse SSE', () => {
    expect(src).toMatch(/setTimeout/);
  });
});
