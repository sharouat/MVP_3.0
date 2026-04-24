// SURFACE [S32] — Settings page | Criterion addressed: 1
// Minimal settings page: profile info from /auth/me, logout, app metadata.
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { SkeletonBlock } from '@/components/SkeletonCard';
import { PRODUCT_EDITION, PRODUCT_VERSION } from '@/lib/product';

const ROLE_LABELS: Record<string, string> = {
  admin: 'Administrator',
  demo_user: 'Demo User',
};

export default function SettingsPage() {
  const router = useRouter();
  const { user, isLoading, isAuthenticated, authState, logout } = useAuth();

  useEffect(() => {
    document.title = 'Settings · ARAMIS';
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-surface-container-lowest">
        <div className="max-w-3xl mx-auto px-8 py-10 space-y-6">
          <SkeletonBlock className="h-10 w-48" />
          <SkeletonBlock className="h-64 w-full" />
          <SkeletonBlock className="h-40 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div id="main-content" className="min-h-screen bg-surface-container-lowest">
      <div className="max-w-3xl mx-auto px-8 py-10">

        {/* ─── Header ────────────────────────────────────────────────────── */}
        <header className="mb-10">
          <h1 className="text-3xl font-extrabold font-headline tracking-tight text-on-surface">Settings</h1>
          <p className="text-on-surface-variant/60 text-sm mt-1">Account and application preferences</p>
        </header>

        {/* ─── Profile Section ───────────────────────────────────────────── */}
        <section className="bg-surface-container-low rounded-2xl border border-outline-variant/10 overflow-hidden mb-6">
          <div className="px-8 py-6 border-b border-outline-variant/10">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-on-surface-variant" aria-hidden="true">person</span>
              <h2 className="text-lg font-bold font-headline text-on-surface">Profile</h2>
            </div>
          </div>

          <div className="px-8 py-6 space-y-6">
            {/* Email */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] text-on-surface-variant/50 uppercase tracking-widest font-bold mb-1">Email Address</p>
                <p className="text-sm text-on-surface font-mono">{user?.email ?? '—'}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <span className="material-symbols-outlined text-primary" aria-hidden="true">mail</span>
              </div>
            </div>

            {/* Role */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] text-on-surface-variant/50 uppercase tracking-widest font-bold mb-1">Role</p>
                <p className="text-sm text-on-surface">{user?.role ? (ROLE_LABELS[user.role] ?? user.role) : '—'}</p>
              </div>
              <span className="px-3 py-1 rounded-full bg-tertiary/10 text-tertiary text-[10px] font-bold uppercase tracking-widest border border-tertiary/20">
                {user?.role ?? 'unknown'}
              </span>
            </div>

            {/* User ID */}
            <div>
              <p className="text-[10px] text-on-surface-variant/50 uppercase tracking-widest font-bold mb-1">User ID</p>
              <p className="text-xs text-on-surface-variant/40 font-mono">{user?.id ?? '—'}</p>
            </div>
          </div>
        </section>

        {/* ─── Application Section ───────────────────────────────────────── */}
        <section className="bg-surface-container-low rounded-2xl border border-outline-variant/10 overflow-hidden mb-6">
          <div className="px-8 py-6 border-b border-outline-variant/10">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-on-surface-variant" aria-hidden="true">tune</span>
              <h2 className="text-lg font-bold font-headline text-on-surface">Application</h2>
            </div>
          </div>

          <div className="px-8 py-6 space-y-6">
            {/* Theme */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] text-on-surface-variant/50 uppercase tracking-widest font-bold mb-1">Theme</p>
                <p className="text-sm text-on-surface">Dark - {PRODUCT_EDITION}</p>
              </div>
              <span className="px-3 py-1 rounded-full bg-surface-container-highest text-on-surface-variant text-[10px] font-bold uppercase tracking-widest">
                Default
              </span>
            </div>

            {/* Version */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] text-on-surface-variant/50 uppercase tracking-widest font-bold mb-1">Version</p>
                <p className="text-sm text-on-surface font-mono">{PRODUCT_VERSION}</p>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-tertiary rounded-full animate-pulse" />
                <span className="text-[10px] text-on-surface-variant/50 font-mono uppercase tracking-wider">Observatory Active</span>
              </div>
            </div>
          </div>
        </section>

        {/* ─── Danger Zone ───────────────────────────────────────────────── */}
        <section className="bg-surface-container-low rounded-2xl border border-error/10 overflow-hidden">
          <div className="px-8 py-6 border-b border-error/10">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-error" aria-hidden="true">warning</span>
              <h2 className="text-lg font-bold font-headline text-error">Session</h2>
            </div>
          </div>

          <div className="px-8 py-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-on-surface">Sign out</p>
                <p className="text-xs text-on-surface-variant/50 mt-0.5">End your current session and return to the login screen.</p>
              </div>
              <button
                onClick={logout}
                className="px-5 py-2.5 rounded-xl bg-error/10 text-error font-bold text-sm border border-error/20 hover:bg-error/20 transition-all active:scale-95"
              >
                Sign out
              </button>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}

