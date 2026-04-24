import { describe, expect, it } from 'vitest';
import { AuthErrorCodeSchema, AuthMeResponseSchema, AuthStateSchema } from './auth';

describe('shared auth contracts', () => {
  it('defines the stable auth states', () => {
    expect(AuthStateSchema.options).toEqual(['loading', 'authenticated', 'anonymous', 'degraded']);
  });

  it('defines API auth error codes used by the web classifier', () => {
    expect(AuthErrorCodeSchema.options).toEqual([
      'NO_SESSION',
      'INVALID_SESSION',
      'AUTH_ERROR',
    ]);
  });

  it('validates /auth/me responses', () => {
    expect(() =>
      AuthMeResponseSchema.parse({
        user: {
          id: '550e8400-e29b-41d4-a716-446655440000',
          email: 'demo@aramis.ai',
          role: 'demo_user',
        },
      })
    ).not.toThrow();
  });
});
