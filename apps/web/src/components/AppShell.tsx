'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Sidebar } from '@/components/Sidebar';
import { MobileNav } from '@/components/MobileNav';
import { useAuth } from '@/hooks/useAuth';
import { AuthProvider } from '@/contexts/AuthContext';
import { NotificationsProvider } from '@/contexts/NotificationsContext';
import { getAuthGuardDecision } from '@/lib/auth-state';

const PUBLIC_ROUTES = ['/', '/login'];

function isPublicRoute(pathname: string): boolean {
  return PUBLIC_ROUTES.includes(pathname);
}

interface AppShellProps {
  children: React.ReactNode;
}

function AppShellInner({ children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { isLoading, isAuthenticated, authState } = useAuth();
  const isPublic = isPublicRoute(pathname);
  const decision = isPublic
    ? { kind: 'allow' as const }
    : getAuthGuardDecision(authState, isAuthenticated, pathname);

  useEffect(() => {
    if (decision.kind === 'redirect_login') {
      router.push(decision.redirectTo);
    }
  }, [decision, router]);

  if (isPublic) {
    return <>{children}</>;
  }

  if (isLoading || decision.kind === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-container border-t-transparent" />
      </div>
    );
  }

  if (decision.kind === 'redirect_login') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-container border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <MobileNav />
      <main id="main-content" className="flex flex-1 flex-col overflow-x-hidden bg-surface md:ml-64">
        {children}
      </main>
    </div>
  );
}

export function AppShell({ children }: AppShellProps) {
  return (
    <AuthProvider>
      <NotificationsProvider>
        <AppShellInner>{children}</AppShellInner>
      </NotificationsProvider>
    </AuthProvider>
  );
}
