import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const src = readFileSync(
  resolve(process.cwd(), 'src/app/monitoring/page.tsx'),
  'utf-8'
);

describe('monitoring/page.tsx — endpoints réels /queue et /alerts', () => {
  it('appelle /monitoring/queue', () => {
    expect(src).toMatch(/monitoring\/queue|\/queue/);
    expect(src).toContain('/monitoring/queue');
  });

  it('appelle /monitoring/alerts', () => {
    expect(src).toMatch(/monitoring\/alerts|\/alerts/);
    expect(src).toContain('/monitoring/alerts');
  });

  it('stocke les données de queue dans un état React (useState)', () => {
    expect(src).toMatch(/queueData|queue_data|queueCounts/);
  });

  it('stocke les alertes réelles dans un état React (useState)', () => {
    expect(src).toMatch(/realAlerts|real_alerts|alertsData/);
  });

  it('le DemoNotice mis à jour ne prétend plus que 0 backend est connecté', () => {
    expect(src).not.toContain('No backend monitoring API or real telemetry feed is connected yet');
  });

  it('affiche les alertes réelles (itère sur realAlerts ou équivalent)', () => {
    expect(src).toMatch(/realAlerts\.map|realAlerts\.length|alertsData/);
  });

  it('affiche les compteurs queue (queued, running)', () => {
    expect(src).toMatch(/queueData|queued|running/);
  });

  it('conserve le fetch /monitoring/health (uptime et mémoire réels)', () => {
    expect(src).toContain('/monitoring/health');
  });
});

describe('monitoring/page.tsx — suppression CHANNELS/INITIAL_ALERTS, DemoNotice scoped', () => {
  it('INITIAL_ALERTS constant est supprimé (code mort)', () => {
    expect(src).not.toMatch(/const INITIAL_ALERTS/);
  });

  it('CHANNELS constant est supprimé (fake data hardcodé)', () => {
    expect(src).not.toMatch(/const CHANNELS:/);
  });

  it('DemoNotice utilise tone="decorative" (scoped aux sparklines, plus tone="demo")', () => {
    expect(src).toMatch(/tone=["']decorative["']/);
    expect(src).not.toMatch(/tone=["']demo["']/);
  });

  it('queueData stocke run_counts pour le breakdown par statut', () => {
    expect(src).toMatch(/run_counts/);
  });

  it('un panel affiche les entrées de run_counts via Object.entries ou .map', () => {
    expect(src).toMatch(/run_counts.*map|Object\.entries.*run_counts/s);
  });
});
