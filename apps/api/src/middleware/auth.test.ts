import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Hono } from 'hono';

vi.mock('../services/auth-service', () => ({
  getSessionUser: vi.fn().mockResolvedValue(null),
}));

vi.mock('@aramis/config', () => ({
  getApiEnv: vi.fn(),
}));

import { getApiEnv } from '@aramis/config';
import { requireWorkerAuth, requireAuthOrWorker } from './auth';

const REAL_TOKEN = 'test-secret-worker-token-xyz-12345';

describe('requireWorkerAuth', () => {
  beforeEach(() => {
    vi.mocked(getApiEnv).mockReturnValue({ WORKER_API_TOKEN: REAL_TOKEN } as any);
  });

  it('accepts request with the correct worker token', async () => {
    const app = new Hono();
    app.use('*', requireWorkerAuth);
    app.get('/', (c) => c.json({ ok: true }));

    const res = await app.request('/', {
      headers: { 'x-aramis-worker-token': REAL_TOKEN },
    });
    expect(res.status).toBe(200);
  });

  it('rejects request with no token (401)', async () => {
    const app = new Hono();
    app.use('*', requireWorkerAuth);
    app.get('/', (c) => c.json({ ok: true }));

    const res = await app.request('/');
    expect(res.status).toBe(401);
  });

  it('rejects request with a wrong token (401)', async () => {
    const app = new Hono();
    app.use('*', requireWorkerAuth);
    app.get('/', (c) => c.json({ ok: true }));

    const res = await app.request('/', {
      headers: { 'x-aramis-worker-token': 'wrong-token' },
    });
    expect(res.status).toBe(401);
  });

  it('reads token from getApiEnv — hardcoded fallback is rejected', async () => {
    vi.mocked(getApiEnv).mockReturnValue({ WORKER_API_TOKEN: 'actual-configured-token' } as any);

    const origEnv = process.env.WORKER_API_TOKEN;
    process.env.WORKER_API_TOKEN = 'from-process-env-not-config';

    const app = new Hono();
    app.use('*', requireWorkerAuth);
    app.get('/', (c) => c.json({ ok: true }));

    try {
      // Only the getApiEnv() value should be accepted
      const resConfig = await app.request('/', {
        headers: { 'x-aramis-worker-token': 'actual-configured-token' },
      });
      // OLD code: reads process.env → 401 (FAIL)
      // NEW code: reads getApiEnv() → 200 (PASS)
      expect(resConfig.status).toBe(200);

      const resFallback = await app.request('/', {
        headers: { 'x-aramis-worker-token': 'aramis-worker-dev-token' },
      });
      expect(resFallback.status).toBe(401);
    } finally {
      if (origEnv === undefined) delete process.env.WORKER_API_TOKEN;
      else process.env.WORKER_API_TOKEN = origEnv;
    }
  });

  it('uses timing-safe comparison — token prefix is rejected', async () => {
    const app = new Hono();
    app.use('*', requireWorkerAuth);
    app.get('/', (c) => c.json({ ok: true }));

    const res = await app.request('/', {
      headers: { 'x-aramis-worker-token': REAL_TOKEN.slice(0, -1) },
    });
    expect(res.status).toBe(401);
  });
});

describe('requireAuthOrWorker', () => {
  beforeEach(() => {
    vi.mocked(getApiEnv).mockReturnValue({ WORKER_API_TOKEN: REAL_TOKEN } as any);
  });

  it('passes a valid worker token through without a session', async () => {
    const app = new Hono();
    app.use('*', requireAuthOrWorker);
    app.get('/', (c) => c.json({ ok: true }));

    const res = await app.request('/', {
      headers: { 'x-aramis-worker-token': REAL_TOKEN },
    });
    expect(res.status).toBe(200);
  });

  it('rejects requests with neither valid session nor worker token', async () => {
    const app = new Hono();
    app.use('*', requireAuthOrWorker);
    app.get('/', (c) => c.json({ ok: true }));

    const res = await app.request('/');
    expect(res.status).toBe(401);
  });
});
