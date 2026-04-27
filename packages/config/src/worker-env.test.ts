import { describe, it, expect } from 'vitest';
import { WorkerEnvSchema } from './worker';

const VALID_ENV = {
  DATABASE_URL: 'postgresql://localhost/aramis',
  WORKER_API_TOKEN: 'a-valid-token-that-is-long-enough',
};

describe('WorkerEnvSchema · WORKER_API_TOKEN', () => {
  it('accepts a configured token', () => {
    expect(WorkerEnvSchema.safeParse(VALID_ENV).success).toBe(true);
  });

  it('rejects missing WORKER_API_TOKEN — no hardcoded fallback', () => {
    // OLD schema: .default('aramis-worker-dev-token') → success = true
    // NEW schema: required, no default            → success = false
    const result = WorkerEnvSchema.safeParse({ DATABASE_URL: 'postgresql://localhost/aramis' });
    expect(result.success).toBe(false);
  });

  it('rejects an empty string', () => {
    const result = WorkerEnvSchema.safeParse({ ...VALID_ENV, WORKER_API_TOKEN: '' });
    expect(result.success).toBe(false);
  });
});
