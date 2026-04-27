import { describe, it, expect } from 'vitest';
import { ApiEnvSchema } from './api';

const VALID_ENV = {
  DATABASE_URL: 'postgresql://localhost/aramis',
  SESSION_SECRET: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
  APP_BASE_URL: 'http://localhost:3000',
  WORKER_API_TOKEN: 'a-valid-token-that-is-long-enough',
};

describe('ApiEnvSchema · WORKER_API_TOKEN', () => {
  it('accepts a configured token', () => {
    expect(ApiEnvSchema.safeParse(VALID_ENV).success).toBe(true);
  });

  it('rejects missing WORKER_API_TOKEN — no hardcoded fallback', () => {
    const { WORKER_API_TOKEN, ...rest } = VALID_ENV;
    // OLD schema: .default('aramis-worker-dev-token') → success = true
    // NEW schema: required, no default            → success = false
    const result = ApiEnvSchema.safeParse(rest);
    expect(result.success).toBe(false);
  });

  it('rejects an empty string', () => {
    const result = ApiEnvSchema.safeParse({ ...VALID_ENV, WORKER_API_TOKEN: '' });
    expect(result.success).toBe(false);
  });
});
