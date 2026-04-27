'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { AuthMeResponse, AuthState, AuthUser } from '@aramis/shared/schemas';
import { api } from '@/lib/api/client';
import { classifyAuthCheck } from '@/lib/auth-state';

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  authState: AuthState;
  authError: string | null;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authState, setAuthState] = useState<AuthState>('loading');
  const [authError, setAuthError] = useState<string | null>(null);

  const userRef = useRef(user);
  useEffect(() => { userRef.current = user; }, [user]);

  const checkAuth = useCallback(async () => {
    try {
      const data = await api.get<AuthMeResponse>('/auth/me');
      const next = classifyAuthCheck({ ok: true, user: data.user, previousUser: userRef.current });
      setUser(next.user);
      setAuthState(next.authState);
      setAuthError(next.authError);
    } catch (err: unknown) {
      const next = classifyAuthCheck({
        ok: false,
        status: (err as { status?: number })?.status,
        code: (err as { code?: string })?.code,
        previousUser: userRef.current,
      });
      setUser(next.user);
      setAuthState(next.authState);
      setAuthError(next.authError);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void checkAuth();
    const interval = setInterval(checkAuth, 30_000);
    return () => clearInterval(interval);
  }, [checkAuth]);

  useEffect(() => {
    const handleFocus = () => void checkAuth();
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [checkAuth]);

  const logout = useCallback(async () => {
    try { await api.post('/auth/logout', undefined); } catch { /* ignore */ }
    finally {
      setUser(null);
      setAuthState('anonymous');
      setAuthError(null);
      router.push('/login');
    }
  }, [router]);

  return (
    <AuthContext.Provider value={{
      user,
      isLoading,
      isAuthenticated: user !== null,
      authState,
      authError,
      logout,
      checkAuth,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuthContext must be used within AuthProvider');
  return ctx;
}
