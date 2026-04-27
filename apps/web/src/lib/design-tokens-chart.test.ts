import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const tokenSrc = readFileSync(resolve(process.cwd(), 'src/lib/design-tokens.ts'), 'utf-8');
const dashboardSrc = readFileSync(resolve(process.cwd(), 'src/components/ResultsDashboard.tsx'), 'utf-8');
const analyticsSrc = readFileSync(
  resolve(process.cwd(), 'src/app/runs/[id]/analytics/page.tsx'),
  'utf-8'
);

const HEX_RE = /^#[0-9a-fA-F]{3,6}$/;

describe('design-tokens.ts — section CHART', () => {
  it('exporte CHART depuis design-tokens.ts', () => {
    expect(tokenSrc).toMatch(/export\s+const\s+CHART/);
  });

  it('CHART.success est un hex valide', () => {
    const m = tokenSrc.match(/success:\s*['"]([^'"]+)['"]/);
    expect(m).not.toBeNull();
    expect(HEX_RE.test(m![1])).toBe(true);
  });

  it('CHART.warning est un hex valide', () => {
    const m = tokenSrc.match(/warning:\s*['"]([^'"]+)['"]/);
    expect(m).not.toBeNull();
    expect(HEX_RE.test(m![1])).toBe(true);
  });

  it('CHART.error est un hex valide', () => {
    const m = tokenSrc.match(/error:\s*['"]([^'"]+)['"]/);
    expect(m).not.toBeNull();
    expect(HEX_RE.test(m![1])).toBe(true);
  });

  it('CHART.series est un tableau d\'au moins 4 hex', () => {
    const m = tokenSrc.match(/series:\s*\[([^\]]+)\]/);
    expect(m).not.toBeNull();
    const items = m![1].match(/#[0-9a-fA-F]{3,6}/g) ?? [];
    expect(items.length).toBeGreaterThanOrEqual(4);
  });
});

describe('ResultsDashboard.tsx — plus de hex hardcodés chart', () => {
  it('ne contient plus #00c853 en dur', () => {
    expect(dashboardSrc).not.toContain('#00c853');
  });

  it('ne contient plus #ff6d00 en dur', () => {
    expect(dashboardSrc).not.toContain('#ff6d00');
  });

  it('ne contient plus #d50000 en dur', () => {
    expect(dashboardSrc).not.toContain('#d50000');
  });

  it('importe CHART depuis design-tokens', () => {
    expect(dashboardSrc).toMatch(/CHART.*design-tokens|design-tokens.*CHART/);
  });
});

describe('analytics/page.tsx — SPARKLINE_COLORS supprimé', () => {
  it('ne définit plus const SPARKLINE_COLORS localement', () => {
    expect(analyticsSrc).not.toMatch(/const\s+SPARKLINE_COLORS/);
  });

  it('importe les couleurs depuis design-tokens ou COLORS', () => {
    expect(analyticsSrc).toMatch(/design-tokens|COLORS/);
  });
});
