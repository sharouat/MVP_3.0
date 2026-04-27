'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';

export default function Home() {
  const router = useRouter();
  const { isAuthenticated, authState } = useAuth();

  useEffect(() => {
    document.title = 'ARAMIS — Internal ML Tracker';
  }, []);

  useEffect(() => {
    if (isAuthenticated || authState === 'degraded') {
      router.replace('/runs');
    }
  }, [isAuthenticated, authState, router]);

  if (isAuthenticated || authState === 'degraded') {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-surface-container-highest border-t-primary-container rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-container-lowest flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm text-center space-y-8">
        <div className="space-y-3">
          <h1 className="text-4xl font-extrabold font-headline tracking-tighter text-on-surface">
            ARAMIS
          </h1>
          <p className="text-on-surface-variant text-sm">
            Internal ML experiment tracker. Upload tabular data, launch ARAMIS runs, inspect results.
          </p>
        </div>

        <Link
          href="/login"
          className="block w-full py-3 bg-primary-container text-on-primary-container font-bold rounded-xl hover:brightness-110 active:scale-95 transition-all"
        >
          Sign in
        </Link>

        <p className="text-[10px] text-on-surface-variant/30 uppercase tracking-widest font-mono">
          Internal use only
        </p>
      </div>
    </div>
  );
}
