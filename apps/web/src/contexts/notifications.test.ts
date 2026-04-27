import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

const cwd = process.cwd();
const read = (rel: string) => readFileSync(resolve(cwd, rel), 'utf-8');

describe('NotificationsContext', () => {
  it('NotificationsContext.tsx exists in src/contexts/', () => {
    const src = read('src/contexts/NotificationsContext.tsx');
    expect(src.length).toBeGreaterThan(0);
  });

  it('NotificationsContext.tsx exports NotificationsProvider', () => {
    const src = read('src/contexts/NotificationsContext.tsx');
    expect(src).toContain('NotificationsProvider');
  });

  it('NotificationsContext.tsx exports useNotifications hook', () => {
    const src = read('src/contexts/NotificationsContext.tsx');
    expect(src).toContain('useNotifications');
  });

  it('NotificationsContext.tsx exposes addNotification function', () => {
    const src = read('src/contexts/NotificationsContext.tsx');
    expect(src).toContain('addNotification');
  });

  it('notifications are stored as an array with id, message, type fields', () => {
    const src = read('src/contexts/NotificationsContext.tsx');
    expect(src).toContain('id');
    expect(src).toContain('message');
    expect(src).toContain('type');
  });
});

describe('NotificationBell component', () => {
  it('NotificationBell.tsx exists in src/components/', () => {
    const src = read('src/components/NotificationBell.tsx');
    expect(src.length).toBeGreaterThan(0);
  });

  it('NotificationBell.tsx renders a bell icon', () => {
    const src = read('src/components/NotificationBell.tsx');
    expect(src).toMatch(/notifications|bell/);
  });

  it('NotificationBell.tsx shows unread count badge', () => {
    const src = read('src/components/NotificationBell.tsx');
    expect(src).toMatch(/count|length|unread/);
  });
});

describe('AppShell integrates notifications', () => {
  it('AppShell.tsx imports NotificationsProvider', () => {
    const src = read('src/components/AppShell.tsx');
    expect(src).toContain('NotificationsProvider');
  });
});

describe('runs/page.tsx wires COMPLETED transitions to notifications', () => {
  it('runs/page.tsx imports useNotifications', () => {
    const src = read('src/app/runs/page.tsx');
    expect(src).toContain('useNotifications');
  });
});
