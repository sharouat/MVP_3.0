import { describe, expect, it } from 'vitest';
import {
  classifyAuthCheck,
  getAuthGuardDecision,
  mutationAllowedForAuthState,
} from './auth-state';

describe('auth-state decision helpers', () => {
  it('classifies a successful /auth/me response as authenticated', () => {
    const state = classifyAuthCheck({
      ok: true,
      user: {
        id: '550e8400-e29b-41d4-a716-446655440000',
        email: 'demo@aramis.ai',
        role: 'demo_user',
      },
      previousUser: null,
    });

    expect(state.authState).toBe('authenticated');
    expect(state.user?.email).toBe('demo@aramis.ai');
  });

  it('classifies 401 session errors as anonymous', () => {
    for (const code of ['NO_SESSION', 'INVALID_SESSION'] as const) {
      const state = classifyAuthCheck({
        ok: false,
        status: 401,
        code,
        previousUser: {
          id: '550e8400-e29b-41d4-a716-446655440000',
          email: 'demo@aramis.ai',
          role: 'demo_user',
        },
      });

      expect(state.authState).toBe('anonymous');
      expect(state.user).toBeNull();
    }
  });

  it('classifies 5xx or network errors as degraded without dropping a known user', () => {
    const previousUser = {
      id: '550e8400-e29b-41d4-a716-446655440000',
      email: 'demo@aramis.ai',
      role: 'demo_user' as const,
    };

    expect(
      classifyAuthCheck({ ok: false, status: 500, code: 'AUTH_ERROR', previousUser }).authState
    ).toBe('degraded');
    expect(
      classifyAuthCheck({ ok: false, status: 0, previousUser }).user
    ).toEqual(previousUser);
  });

  it('redirects only anonymous protected-route users', () => {
    expect(getAuthGuardDecision('anonymous', false, '/runs').kind).toBe('redirect_login');
    expect(getAuthGuardDecision('degraded', false, '/runs').kind).toBe('allow_degraded');
    expect(getAuthGuardDecision('authenticated', true, '/runs').kind).toBe('allow');
  });

  it('blocks mutations while degraded', () => {
    expect(mutationAllowedForAuthState('authenticated')).toBe(true);
    expect(mutationAllowedForAuthState('degraded')).toBe(false);
    expect(mutationAllowedForAuthState('anonymous')).toBe(false);
  });
});
