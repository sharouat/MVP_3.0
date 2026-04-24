/**
 * Home — NC-002 (spec §3.1 / Act 1)
 * Authenticated users → redirect to /runs.
 * Anonymous users    → Stitch dark landing page with Observatory aesthetic.
 */
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';

export default function Home() {
  const router = useRouter();
  const { isAuthenticated, authState } = useAuth();

  useEffect(() => {
    document.title = 'ARAMIS — Zero Infrastructure. Instant Results.';
  }, []);

  // Authenticated users land directly on their runs dashboard
  useEffect(() => {
    if (isAuthenticated || authState === 'degraded') {
      router.replace('/runs');
    }
  }, [isAuthenticated, authState, router]);

  // Spinner only while redirect is in progress (authenticated or degraded → /runs)
  if (isAuthenticated || authState === 'degraded') {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-surface-container-highest border-t-primary-container rounded-full animate-spin" />
      </div>
    );
  }

  // ── Landing page — anonymous users ──────────────────────────────────────
  return (
    <div className="min-h-screen bg-surface text-on-surface">
      {/* TopNavBar */}
      <header className="bg-[#111319]/80 backdrop-blur-xl fixed top-0 z-50 flex justify-between items-center w-full px-8 h-16">
        <div className="flex items-center gap-8">
          <span className="text-xl font-bold tracking-tighter text-on-surface font-headline">ARAMIS</span>
          <nav className="hidden md:flex gap-6 items-center" aria-label="Marketing navigation">
            <Link
              href="/login?redirect=%2Fruns"
              className="text-on-surface-variant/60 hover:text-on-surface transition-colors font-headline tracking-tight"
            >
              Runs
            </Link>
            <Link
              href="/login?redirect=%2Fdatasets"
              className="text-on-surface-variant/60 hover:text-on-surface transition-colors font-headline tracking-tight"
            >
              Datasets
            </Link>
            <span
              aria-disabled="true"
              title="Available after sign-in from completed runs"
              className="text-on-surface-variant/40 font-headline tracking-tight cursor-not-allowed"
            >
              Model Insights
            </span>
          </nav>
        </div>
        <div className="flex items-center gap-4">
          <Link
            href="/login"
            className="text-sm text-on-surface-variant hover:text-on-surface transition-colors font-headline tracking-tight"
          >
            Sign in
          </Link>
          <Link
            href="/login"
            className="px-5 py-2 bg-primary-container text-on-primary-container text-sm font-bold rounded-xl hover:opacity-90 transition-all active:scale-95"
          >
            Get started
          </Link>
        </div>
      </header>

      <main id="main-content" className="pt-16">
        {/* ── Hero Section ─────────────────────────────────────────────── */}
        <section className="relative min-h-[90vh] flex flex-col items-center justify-center px-6 overflow-hidden">
          {/* Background Glow */}
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-primary-container/20 blur-[120px] rounded-full -z-10" />

          <div className="max-w-4xl text-center space-y-8">
            {/* Version badge */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-surface-container-high ring-1 ring-outline-variant/15 text-primary text-sm font-medium tracking-wide">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">auto_awesome</span>
              Current internal demo
            </div>

            <h1 className="text-6xl md:text-8xl font-extrabold font-headline tracking-tighter leading-[0.9] text-on-surface">
              CSV in.{' '}<br />
              <span className="bg-gradient-to-r from-primary to-primary-container bg-clip-text text-transparent">
                Ranked results out.
              </span>
            </h1>

            <p className="text-xl md:text-2xl text-on-surface-variant max-w-2xl mx-auto font-light leading-relaxed">
              Upload tabular CSVs, launch deterministic ARAMIS runs, and inspect completed results in a single workspace.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
              <Link
                href="/login"
                className="px-8 py-4 bg-gradient-to-r from-primary to-primary-container text-on-primary font-bold rounded-xl hover:scale-[1.02] active:scale-95 transition-all shadow-xl shadow-primary-container/20"
              >
                Sign in to demo
              </Link>
              <Link
                href="/login"
                className="px-8 py-4 bg-surface-container-highest text-on-surface font-bold rounded-xl hover:bg-surface-bright transition-all"
              >
                Open demo workspace
              </Link>
            </div>
          </div>

          {/* Dashboard Preview (CSS-only, no external image) */}
          <div className="mt-20 w-full max-w-6xl mx-auto rounded-2xl p-2 bg-surface-container-low ring-1 ring-outline-variant/10 shadow-2xl">
            <div className="rounded-xl overflow-hidden aspect-video bg-surface-container-lowest relative">
              <div className="w-full h-full bg-gradient-to-br from-primary/10 via-surface-container-lowest to-tertiary/5" />
              <div className="absolute inset-0 bg-gradient-to-t from-surface-container-low via-transparent to-transparent" />
              {/* Decorative grid pattern */}
              <div className="absolute inset-0 opacity-[0.03]" style={{
                backgroundImage: 'linear-gradient(to right, #bac3ff 1px, transparent 1px), linear-gradient(to bottom, #bac3ff 1px, transparent 1px)',
                backgroundSize: '40px 40px',
              }} />
            </div>
          </div>
        </section>

        {/* ── Bento Value Props ────────────────────────────────────────── */}
        <section className="py-24 px-8 max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Large Feature */}
            <div className="md:col-span-8 bg-surface-container-low rounded-3xl p-10 flex flex-col justify-between min-h-[400px] group hover:bg-surface-container transition-all">
              <div>
                <div className="w-12 h-12 rounded-xl bg-primary-container/20 flex items-center justify-center text-primary mb-6">
                  <span className="material-symbols-outlined" aria-hidden="true">monitoring</span>
                </div>
                <h3 className="text-3xl font-bold font-headline mb-4">Deterministic run screening</h3>
                <p className="text-on-surface-variant text-lg max-w-md">
                  ARAMIS runs the supported search profiles, tracks phase progress, and surfaces the best observed score for each completed experiment.
                </p>
              </div>
              <div className="mt-8 flex gap-2 overflow-hidden">
                <div className="px-4 py-2 bg-surface-container-highest rounded-xl text-xs font-mono text-tertiary">{'runs: queued -> running -> completed'}</div>
                <div className="px-4 py-2 bg-surface-container-highest rounded-xl text-xs font-mono text-primary">results: scores + artifacts</div>
                <div className="px-4 py-2 bg-surface-container-highest rounded-xl text-xs font-mono text-on-surface-variant">views: dashboard + deep dives</div>
              </div>
            </div>

            {/* Small Feature 1 */}
            <div className="md:col-span-4 bg-surface-container-low rounded-3xl p-10 group hover:bg-surface-container transition-all">
              <div className="w-12 h-12 rounded-xl bg-tertiary/10 flex items-center justify-center text-tertiary mb-6">
                <span className="material-symbols-outlined" aria-hidden="true">csv</span>
              </div>
              <h3 className="text-2xl font-bold font-headline mb-4">Tabular CSV support</h3>
              <p className="text-on-surface-variant">
                Upload a training CSV, optionally attach a submission dataset, inspect the schema preview, then choose the target column before launch.
              </p>
            </div>

            {/* Small Feature 2 */}
            <div className="md:col-span-4 bg-surface-container-low rounded-3xl p-10 group hover:bg-surface-container transition-all">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary mb-6">
                <span className="material-symbols-outlined" aria-hidden="true">terminal</span>
              </div>
              <h3 className="text-2xl font-bold font-headline mb-4">Generated run artifacts</h3>
              <p className="text-on-surface-variant">
                Download the reports, CSV outputs, diagnostics and logs emitted by completed runs from the results workspace.
              </p>
            </div>

            {/* Medium Feature */}
            <div className="md:col-span-8 bg-gradient-to-br from-surface-container-low to-surface-container rounded-3xl p-10 flex items-center gap-12 overflow-hidden relative">
              <div className="relative z-10 flex-1">
                <h3 className="text-3xl font-bold font-headline mb-4">Focused run review</h3>
                <p className="text-on-surface-variant text-lg">
                  Move from the main run view to configuration, champion, accuracy and performance pages, with explicit proxy labels where backend detail is unavailable.
                </p>
              </div>
              <div className="hidden lg:block w-1/3 relative h-full">
                <span className="material-symbols-outlined text-[180px] absolute -right-10 -bottom-10 opacity-5 text-primary" aria-hidden="true">sensors</span>
              </div>
            </div>
          </div>
        </section>

        {/* ── Stats Section ────────────────────────────────────────────── */}
        <section className="bg-surface-container-lowest py-24 px-8">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-end justify-between gap-12">
            <div className="space-y-4">
              <h2 className="text-4xl md:text-5xl font-bold font-headline tracking-tighter">Built for real runs.</h2>
              <p className="text-on-surface-variant max-w-xl text-lg">
                This web demo stays on concrete capabilities: dataset upload, run creation, progress tracking and completed-run inspection.
              </p>
            </div>
            <div className="grid grid-cols-2 md:flex gap-12 text-left">
              <div className="space-y-1">
                <div className="text-5xl font-extrabold font-headline text-tertiary">3</div>
                <div className="text-xs uppercase tracking-widest text-on-surface-variant font-bold">Supported Profiles</div>
              </div>
              <div className="space-y-1">
                <div className="text-5xl font-extrabold font-headline text-primary">2</div>
                <div className="text-xs uppercase tracking-widest text-on-surface-variant font-bold">Dataset Inputs</div>
              </div>
              <div className="space-y-1">
                <div className="text-5xl font-extrabold font-headline text-on-surface">3</div>
                <div className="text-xs uppercase tracking-widest text-on-surface-variant font-bold">Dedicated DTO Views</div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Bottom CTA ───────────────────────────────────────────────── */}
        <section className="py-32 px-8">
          <div className="max-w-5xl mx-auto rounded-[2.5rem] bg-gradient-to-tr from-primary-container/40 to-surface-container-high p-12 md:p-20 text-center relative overflow-hidden ring-1 ring-white/5">
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-tertiary/10 blur-[80px] rounded-full" />
            <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-primary/10 blur-[80px] rounded-full" />

            <h2 className="text-4xl md:text-6xl font-extrabold font-headline tracking-tight mb-8 relative z-10">
              Ready to launch{' '}<br />your next run?
            </h2>
            <p className="text-on-surface-variant text-xl mb-12 max-w-2xl mx-auto relative z-10">
              Open the internal demo to upload data, launch a run and inspect the generated outputs.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-6 relative z-10">
              <Link
                href="/login"
                className="w-full sm:w-auto px-10 py-5 bg-on-surface text-surface font-black rounded-2xl hover:scale-105 transition-transform active:scale-95"
              >
                Open Demo Sign-in
              </Link>
              <Link
                href="/login"
                className="w-full sm:w-auto px-10 py-5 ring-1 ring-outline-variant/30 text-on-surface font-bold rounded-2xl hover:bg-white/5 transition-all active:scale-95"
              >
                Sign in to Demo
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* ── Footer ───────────────────────────────────────────────────── */}
      <footer className="bg-surface-container-low border-t border-outline-variant/5 pt-20 pb-10 px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-12 mb-20">
            <div className="col-span-2 space-y-6">
              <span className="text-2xl font-black font-headline text-on-surface tracking-tighter">ARAMIS</span>
              <p className="text-on-surface-variant max-w-xs font-light">
                The observatory for your data. Precision intelligence, automated for everyone.
              </p>
            </div>
            <div className="space-y-4">
              <h4 className="font-bold text-on-surface">Platform</h4>
              <ul className="space-y-2 text-on-surface-variant text-sm">
                <li><Link href="/login" className="hover:text-primary transition-colors">Experiments</Link></li>
                <li><Link href="/login" className="hover:text-primary transition-colors">Data Factory</Link></li>
                <li><Link href="/login" className="hover:text-primary transition-colors">AutoML Wizard</Link></li>
              </ul>
            </div>
            <div className="space-y-4">
              <h4 className="font-bold text-on-surface">Resources</h4>
              <ul className="space-y-2 text-on-surface-variant text-sm">
                <li><span className="text-on-surface-variant/40 cursor-not-allowed" aria-disabled="true">Documentation (unavailable in demo)</span></li>
                <li><span className="text-on-surface-variant/40 cursor-not-allowed" aria-disabled="true">API Reference (unavailable in demo)</span></li>
                <li><span className="text-on-surface-variant/40 cursor-not-allowed" aria-disabled="true">Support (unavailable in demo)</span></li>
              </ul>
            </div>
            <div className="space-y-4">
              <h4 className="font-bold text-on-surface">Company</h4>
              <ul className="space-y-2 text-on-surface-variant text-sm">
                <li><span className="text-on-surface-variant/40 cursor-not-allowed" aria-disabled="true">About Us (unavailable in demo)</span></li>
                <li><span className="text-on-surface-variant/40 cursor-not-allowed" aria-disabled="true">Careers (unavailable in demo)</span></li>
                <li><span className="text-on-surface-variant/40 cursor-not-allowed" aria-disabled="true">Blog (unavailable in demo)</span></li>
              </ul>
            </div>
          </div>
          <div className="flex flex-col md:flex-row justify-between items-center pt-8 border-t border-outline-variant/10 text-xs text-on-surface-variant gap-4">
            <p>© 2026 ARAMIS Intelligence. All rights reserved.</p>
            <div className="flex gap-8">
              <span className="text-on-surface-variant/40 cursor-not-allowed" aria-disabled="true">Privacy Policy (unavailable in demo)</span>
              <span className="text-on-surface-variant/40 cursor-not-allowed" aria-disabled="true">Terms of Service (unavailable in demo)</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
