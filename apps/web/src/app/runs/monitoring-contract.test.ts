import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const cwd = process.cwd();
const apiSrc = resolve(cwd, '../../apps/api/src');

describe('API — monitoring router', () => {
  it('monitoring.ts route file exists', () => {
    const src = readFileSync(resolve(apiSrc, 'routes/monitoring.ts'), 'utf-8');
    expect(src.length).toBeGreaterThan(0);
  });

  it('monitoring router handles GET /health', () => {
    const src = readFileSync(resolve(apiSrc, 'routes/monitoring.ts'), 'utf-8');
    expect(src).toMatch(/\.get\s*\(\s*['"]\/health['"]/);
  });

  it('monitoring /health returns memory and uptime metrics', () => {
    const src = readFileSync(resolve(apiSrc, 'routes/monitoring.ts'), 'utf-8');
    expect(src).toMatch(/memory|process\.memoryUsage|heapUsed/);
    expect(src).toMatch(/uptime|process\.uptime/);
  });

  it('monitoring router handles GET /queue', () => {
    const src = readFileSync(resolve(apiSrc, 'routes/monitoring.ts'), 'utf-8');
    expect(src).toMatch(/\.get\s*\(\s*['"]\/queue['"]/);
  });

  it('monitoring router handles GET /alerts', () => {
    const src = readFileSync(resolve(apiSrc, 'routes/monitoring.ts'), 'utf-8');
    expect(src).toMatch(/\.get\s*\(\s*['"]\/alerts['"]/);
  });

  it('monitoring router is mounted in index.ts at /monitoring', () => {
    const src = readFileSync(resolve(apiSrc, 'index.ts'), 'utf-8');
    expect(src).toContain('/monitoring');
    expect(src).toContain('monitoringRouter');
  });
});

describe('frontend — monitoring/page.tsx fetches from API', () => {
  it('monitoring/page.tsx fetches from /monitoring/health', () => {
    const src = readFileSync(
      resolve(cwd, 'src/app/monitoring/page.tsx'),
      'utf-8'
    );
    expect(src).toMatch(/monitoring\/health|\/monitoring/);
  });
});
