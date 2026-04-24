import type { AuthErrorCode, AuthState, AuthUser } from '@aramis/shared/schemas';

export interface AuthCheckSuccess {
  ok: true;
  user: AuthUser;
  previousUser: AuthUser | null;
}

export interface AuthCheckFailure {
  ok: false;
  status?: number;
  code?: AuthErrorCode | string;
  previousUser: AuthUser | null;
}

export type AuthCheckInput = AuthCheckSuccess | AuthCheckFailure;

export interface AuthCheckResult {
  authState: AuthState;
  user: AuthUser | null;
  authError: string | null;
}

export type AuthGuardDecision =
  | { kind: 'allow' }
  | { kind: 'allow_degraded' }
  | { kind: 'loading' }
  | { kind: 'redirect_login'; redirectTo: string };

export function classifyAuthCheck(input: AuthCheckInput): AuthCheckResult {
  if (input.ok) {
    return {
      authState: 'authenticated',
      user: input.user,
      authError: null,
    };
  }

  if (
    input.status === 401 &&
    (input.code === 'NO_SESSION' || input.code === 'INVALID_SESSION' || !input.code)
  ) {
    return {
      authState: 'anonymous',
      user: null,
      authError: null,
    };
  }

  return {
    authState: 'degraded',
    user: input.previousUser,
    authError: 'Failed to verify session',
  };
}

export function getAuthGuardDecision(
  authState: AuthState,
  isAuthenticated: boolean,
  pathname: string
): AuthGuardDecision {
  if (authState === 'loading') {
    return { kind: 'loading' };
  }

  if (authState === 'anonymous' || (!isAuthenticated && authState !== 'degraded')) {
    return {
      kind: 'redirect_login',
      redirectTo: `/login?redirect=${encodeURIComponent(pathname)}`,
    };
  }

  if (authState === 'degraded') {
    return { kind: 'allow_degraded' };
  }

  return { kind: 'allow' };
}

export function canAccessProtectedRoute(
  authState: AuthState,
  isAuthenticated: boolean
): boolean {
  return getAuthGuardDecision(authState, isAuthenticated, '/').kind !== 'redirect_login'
    && authState !== 'loading';
}

export function mutationAllowedForAuthState(authState: AuthState): boolean {
  return authState === 'authenticated';
}
