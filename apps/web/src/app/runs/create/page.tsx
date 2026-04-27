// SURFACE [S8–S14] — Create Run Page | Criterion addressed: 1, 2
// 3-step wizard with Stitch dark Observatory launch animation.
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import RunForm, { type RunFormData } from '@/components/RunForm';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { DemoNotice } from '@/components/DemoNotice';
import { useAuth } from '@/hooks/useAuth';
import { api, mapRun } from '@/lib/api/client';
import { mutationAllowedForAuthState } from '@/lib/auth-state';

const LAUNCH_MESSAGES = [
  'Reading data…',
  'Configuring models…',
  'Optimizing search space…',
  'Launching experiment…',
];

type LaunchState = 'idle' | 'animating' | 'done';

export default function CreateRunPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isLoading: isAuthLoading, authState } = useAuth();
  const initialTrainDatasetId = searchParams?.get('datasetId')?.trim() || undefined;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [launchState, setLaunchState] = useState<LaunchState>('idle');
  const [launchMsgIdx, setLaunchMsgIdx] = useState(0);
  const [launchProgress, setLaunchProgress] = useState(0);
  const launchRunIdRef = useRef<string | null>(null);
  const esRef = useRef<EventSource | null>(null);

  // ── Dirty / leave-confirmation state ─────────────────────────────────────
  const [isDirty, setIsDirty] = useState(false);
  const [showLeaveDialog, setShowLeaveDialog] = useState(false);
  const pendingNavRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    document.title = 'New Run · ARAMIS';
  }, []);

  // Block browser refresh / tab-close when form is dirty
  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  const guardedNavigate = useCallback(
    (navigate: () => void) => {
      if (!isDirty) { navigate(); return; }
      pendingNavRef.current = navigate;
      setShowLeaveDialog(true);
    },
    [isDirty]
  );

  const handleLeaveConfirm = () => {
    setShowLeaveDialog(false);
    setIsDirty(false);
    pendingNavRef.current?.();
    pendingNavRef.current = null;
  };

  const handleLeaveCancel = () => {
    setShowLeaveDialog(false);
    pendingNavRef.current = null;
  };

  const handleSkip = useCallback(() => {
    setLaunchState('done');
    if (launchRunIdRef.current) {
      router.push(`/runs/${launchRunIdRef.current}`);
    }
  }, [router]);

  useEffect(() => {
    if (launchState !== 'animating') return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') handleSkip(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [launchState, handleSkip]);
// Run the launch animation sequence once triggered
  useEffect(() => {
    if (launchState !== 'animating') return;

    let idx = 0;
    setLaunchMsgIdx(0);
    setLaunchProgress(0);

    const interval = setInterval(() => {
      idx += 1;
      if (idx < LAUNCH_MESSAGES.length) {
        setLaunchMsgIdx(idx);
        setLaunchProgress(Math.round((idx / LAUNCH_MESSAGES.length) * 100));
      } else {
        clearInterval(interval);
        setLaunchProgress(100);
        setLaunchState('done');
        if (launchRunIdRef.current) {
          router.push(`/runs/${launchRunIdRef.current}`);
        }
      }
    }, 800);

    return () => clearInterval(interval);
  }, [launchState, router]);

  const handleSubmit = async (formData: RunFormData) => {
    if (!mutationAllowedForAuthState(authState)) {
      setSubmitError('Run creation is unavailable while authentication is degraded.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const raw = await api.post<Record<string, unknown>>('/runs', formData);
      const run = mapRun(raw);

      launchRunIdRef.current = run.id;
      toast.success('Run created — experiment queued');
      setLaunchState('animating');

      const es = api.sse(`/runs/${run.id}/updates`);
      esRef.current = es;
      es.onmessage = () => {
        es.close();
        esRef.current = null;
        router.push(`/runs/${run.id}`);
      };
      setTimeout(() => {
        esRef.current?.close();
        esRef.current = null;
      }, 5000);
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message ?? 'Failed to create run';
      setSubmitError(msg);
      setIsSubmitting(false);
    }
  };

  // ── Loading guard ─────────────────────────────────────────────────────────

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-surface-container-highest border-t-primary-container rounded-full animate-spin" />
      </div>
    );
  }

  // ── Launch animation (Stitch Observatory) ─────────────────────────────────

  if (launchState === 'animating' || launchState === 'done') {
    return (
      <div id="main-content" className="min-h-screen bg-surface flex items-center justify-center relative overflow-hidden">
        {/* Abstract Background */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary-container/5 rounded-full blur-[120px]" />
          <div className="absolute bottom-0 right-0 w-full h-[400px] bg-gradient-to-t from-surface-container-lowest to-transparent" />
        </div>

        <div className="relative z-10 w-full max-w-4xl px-6 flex flex-col items-center">
          <DemoNotice
            tone="demo"
            title="Simulated launch sequence"
            message="The messages and percentage below are a fixed client-side animation. They do not reflect queue state, backend phases or real worker progress."
            className="mb-10 w-full max-w-2xl"
          />

          {/* Central Orbital Spinner */}
          <div className="relative mb-16">
            {/* Outer Pulse Rings */}
            <div className="absolute inset-0 rounded-full border border-primary/20 scale-150 blur-sm" />
            <div className="absolute inset-0 rounded-full border border-primary/10 scale-[2] opacity-50" />
            {/* Main Spinner */}
            <div className="w-48 h-48 rounded-full border-4 border-surface-container-highest border-t-primary-container flex items-center justify-center shadow-[0_0_50px_-10px_rgba(67,97,238,0.3)] bg-surface-container-low/40 backdrop-blur-md animate-spin"
              style={{ animationDuration: '3s' }}
            >
              <div className="text-center animate-none" style={{ animation: 'none' }}>
                <div className="font-mono text-2xl font-bold text-primary">{launchProgress}%</div>
                <div className="text-[10px] uppercase tracking-[0.2em] text-on-surface-variant/60 font-headline mt-1">Ready</div>
              </div>
            </div>
            {/* Floating Data Particle */}
            <div className="absolute -top-4 -right-8 bg-surface-container-high px-3 py-1 rounded-full border border-outline-variant/20 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-tertiary" />
              <span className="font-mono text-[10px] text-on-surface">NODE_01: ACTIVE</span>
            </div>
          </div>

          {/* Initialization Sequence Messages */}
          <div className="w-full max-w-md space-y-4">
            {LAUNCH_MESSAGES.map((msg, i) => {
              const isComplete = i < launchMsgIdx;
              const isActive = i === launchMsgIdx;
              const isPending = i > launchMsgIdx;

              return (
                <div
                  key={msg}
                  className={`flex items-center justify-between rounded-xl transition-all duration-500 ${
                    isActive
                      ? 'p-5 bg-surface-container-high border-l-4 border-primary-container shadow-2xl ring-1 ring-primary/20'
                      : isComplete
                        ? 'p-4 bg-surface-container-low/30'
                        : 'p-4 bg-surface-container-low/10 opacity-40'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    {isComplete && (
                      <span className="material-symbols-outlined text-tertiary" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">check_circle</span>
                    )}
                    {isActive && (
                      <div className="w-5 h-5 rounded-full border-2 border-primary-container border-t-transparent animate-spin" />
                    )}
                    {isPending && (
                      <span className="material-symbols-outlined text-outline" aria-hidden="true">pending</span>
                    )}
                    <span className={`font-headline font-medium ${
                      isActive
                        ? 'font-bold text-primary-container text-lg tracking-tight'
                        : isComplete
                          ? 'text-on-surface/80'
                          : 'text-on-surface-variant'
                    }`}>
                      {msg}
                    </span>
                  </div>
                  <div className="flex flex-col items-end">
                    {isComplete && (
                      <span className="font-mono text-[11px] text-tertiary/60">{(0.3 + i * 0.4).toFixed(2)}s</span>
                    )}
                    {isActive && (
                      <>
                        <span className="font-mono text-[11px] text-primary">PROCESSING</span>
                        <span className="font-mono text-[9px] text-primary/40">ITERATION {Math.round(launchProgress * 0.42)}/42</span>
                      </>
                    )}
                    {isPending && (
                      <span className="font-mono text-[11px] text-outline/40">WAITING</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Skip button */}
          <button
            type="button"
            onClick={handleSkip}
            className="mt-10 text-sm text-on-surface-variant/50 hover:text-on-surface-variant transition-colors"
          >
            Skip →
          </button>

        </div>
      </div>
    );
  }

  // ── Main form ─────────────────────────────────────────────────────────────

  return (
    <div id="main-content" className="min-h-screen bg-surface-container-lowest">
      <div className="max-w-7xl mx-auto px-8 py-10">
        {/* Page header with back button */}
        <div className="mb-8 flex items-center gap-4">
          <button
            type="button"
            onClick={() => guardedNavigate(() => router.push('/runs'))}
            className="w-10 h-10 rounded-xl bg-surface-container-low flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-all active:scale-95"
            aria-label="Back to runs"
          >
            <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>
          </button>
          <div>
            <h1 className="text-2xl font-extrabold font-headline tracking-tight text-on-surface">New Experiment</h1>
            <p className="text-xs text-on-surface-variant/60 font-mono uppercase tracking-wider">Create Run Wizard</p>
          </div>
        </div>

        <RunForm
          onSubmit={handleSubmit}
          isLoading={isSubmitting}
          error={submitError ?? undefined}
          onDirtyChange={setIsDirty}
          initialTrainDatasetId={initialTrainDatasetId}
        />
      </div>

      <ConfirmDialog
        isOpen={showLeaveDialog}
        title="Leave without saving?"
        message="Your configuration will be lost if you leave now."
        confirmText="Leave"
        isDangerous
        onConfirm={handleLeaveConfirm}
        onCancel={handleLeaveCancel}
      />
    </div>
  );
}

