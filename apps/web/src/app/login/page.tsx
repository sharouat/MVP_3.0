// SURFACE [S2] — Login page | Criterion addressed: 1
// v5: Stitch dark "Observatory" layout; Suspense boundary for useSearchParams.
'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ErrorAlert } from '@/components/ErrorAlert';
import { api } from '@/lib/api/client';
import { useAuth } from '@/hooks/useAuth';
import { PRODUCT_EDITION, PRODUCT_NAME, PRODUCT_VERSION } from '@/lib/product';

const VALID_REDIRECT_PREFIXES = ['/runs', '/datasets', '/monitoring', '/settings'];

function sanitizeRedirect(raw: string | null): string {
  if (!raw) return '/runs';
  const decoded = decodeURIComponent(raw);
  if (VALID_REDIRECT_PREFIXES.some((prefix) => decoded.startsWith(prefix))) {
    return decoded;
  }
  return '/runs';
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = sanitizeRedirect(searchParams?.get('redirect') ?? null);

  const { checkAuth } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Sign in · ARAMIS';
  }, []);

  const doLogin = async (emailVal: string, passwordVal: string) => {
    setIsLoading(true);
    setError(null);
    try {
      await api.post('/auth/login', { email: emailVal, password: passwordVal });
      await checkAuth();
      router.push(redirectTo);
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message ?? 'Login failed';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await doLogin(email, password);
  };

  // "Use demo account" — credentials are NEVER placed in DOM attributes or visible text
  const handleDemoLogin = async () => {
    await doLogin('demo@aramis.ai', 'demo123');
  };

  return (
    <div id="main-content" className="min-h-screen bg-surface text-on-surface flex flex-col overflow-hidden">
      {/* Background Decorative Glow (Observatory Aesthetic) */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-primary/5 blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-tertiary/5 blur-[100px]" />
      </div>

      {/* Content Canvas */}
      <main className="relative z-10 flex-grow flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          {/* Logo Branding */}
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-primary-container rounded-xl flex items-center justify-center">
                <span className="material-symbols-outlined text-on-primary-container" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">
                  rocket_launch
                </span>
              </div>
              <span className="font-headline text-3xl font-extrabold tracking-tighter text-on-surface">
                {PRODUCT_NAME}
              </span>
            </div>
            <p className="font-headline text-on-surface-variant/60 tracking-widest text-[10px] font-bold uppercase">
              {PRODUCT_EDITION}
            </p>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="mb-6">
              <ErrorAlert title="Authentication failed" message={error} onDismiss={() => setError(null)} />
            </div>
          )}

          {/* Login Card */}
          <div className="bg-surface-container-low p-8 rounded-xl relative overflow-hidden">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <label
                  htmlFor="email"
                  className="block text-xs font-bold text-on-surface-variant tracking-wider uppercase"
                >
                  Email Address
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-sm" aria-hidden="true">
                    mail
                  </span>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={isLoading}
                    required
                    autoComplete="email"
                    placeholder="demo@aramis.ai"
                    className="w-full bg-surface-container-high border-0 focus:ring-2 focus:ring-primary-container rounded-xl pl-10 pr-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="password"
                  className="block text-xs font-bold text-on-surface-variant tracking-wider uppercase"
                >
                  Password
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-sm" aria-hidden="true">
                    lock
                  </span>
                  <input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isLoading}
                    required
                    autoComplete="current-password"
                    placeholder="••••••••••••"
                    className="w-full bg-surface-container-high border-0 focus:ring-2 focus:ring-primary-container rounded-xl pl-10 pr-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-gradient-to-r from-primary-container to-primary-container/80 text-on-primary-container font-headline font-bold py-3.5 rounded-xl transition-all active:scale-[0.98] hover:shadow-[0_0_20px_rgba(67,97,238,0.3)] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-on-primary-container border-t-transparent rounded-full animate-spin" aria-hidden="true" />
                      Signing in…
                    </>
                  ) : (
                    'Sign in'
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Footer Metadata */}
          <div className="mt-12 flex justify-between items-center px-2">
            <div className="flex items-center gap-4">
              <span className="text-[10px] text-on-surface-variant/40 font-mono tracking-tighter">{PRODUCT_VERSION}</span>
              <div className="w-1 h-1 bg-tertiary rounded-full animate-pulse" aria-hidden="true" />
              <span className="text-[10px] text-on-surface-variant/40 font-mono tracking-tighter uppercase">Observatory Active</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-[10px] font-bold text-on-surface-variant/60">SUPPORT</span>
              <span className="text-[10px] font-bold text-on-surface-variant/60">SECURITY</span>
            </div>
          </div>
        </div>
      </main>

      {/* Right Editorial Panel (visible on lg+) */}
      <aside className="hidden lg:block fixed right-0 top-0 bottom-0 w-1/3 bg-surface-container-lowest overflow-hidden border-l border-outline-variant/5" aria-hidden="true">
        {/* Abstract gradient background instead of external image */}
        <div className="absolute inset-0 opacity-20">
          <div className="w-full h-full bg-gradient-to-br from-primary/20 via-surface-container-lowest to-tertiary/10" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-l from-surface-container-lowest via-surface-container-lowest/80 to-transparent" />

        <div className="relative h-full flex flex-col justify-end p-16 space-y-6">
          <div className="space-y-2">
              <span className="text-tertiary font-mono text-xs tracking-widest uppercase">Demo Access</span>
              <h2 className="font-headline text-4xl font-bold leading-tight text-on-surface">
                Enter the run workspace.
              </h2>
            </div>
            <p className="text-on-surface-variant text-lg leading-relaxed max-w-sm">
              Sign in to browse datasets, launch a run, monitor execution, and inspect completed outputs.
            </p>
            <div className="pt-8 flex gap-8">
              <div>
                <div className="text-2xl font-mono font-bold text-on-surface">3 steps</div>
                <div className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-widest">Run Wizard</div>
              </div>
              <div>
                <div className="text-2xl font-mono font-bold text-on-surface">CSV</div>
                <div className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-widest">Dataset Input</div>
              </div>
            </div>
        </div>
      </aside>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-surface-container-highest border-t-primary-container rounded-full animate-spin" />
      </div>
    }>
      <LoginForm />
    </Suspense>
  );
}
             <div>
                <div className="text-2xl font-mono font-bold text-on-surface">CSV</div>
                <div className="text-[10px] font-bold text-on-surface-variant/60 uppercase tracking-widest">Dataset Input</div>
              </div>
            </div>
        </div>
      </aside>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-surface-container-highest border-t-primary-container rounded-full animate-spin" />
      </div>
    }>
      <LoginForm />
    </Suspense>
  );
}
