// SURFACE [S8–S14] — StepTransition | Criterion addressed: 2
// NC-023: Animated slide transition between wizard steps.
// Direction is tracked by the parent (RunForm) via navigateToStep().
// Respects prefers-reduced-motion — swaps content instantly when set.
'use client';

import { useEffect, useRef, useState } from 'react';

export type TransitionDirection = 'forward' | 'backward';

interface StepTransitionProps {
  /** Unique key for the current step — change triggers the animation */
  stepKey: string;
  direction: TransitionDirection;
  children: React.ReactNode;
}

// Translate classes per phase and direction
function translateClass(phase: 'enter' | 'visible' | 'exit', direction: TransitionDirection): string {
  if (phase === 'visible') return 'translate-x-0 opacity-100';
  if (phase === 'exit')    return direction === 'forward' ? '-translate-x-8 opacity-0' : 'translate-x-8 opacity-0';
  /* enter */              return direction === 'forward' ? 'translate-x-8 opacity-0'  : '-translate-x-8 opacity-0';
}

export function StepTransition({ stepKey, direction, children }: StepTransitionProps) {
  const [displayKey, setDisplayKey] = useState(stepKey);
  const [displayChildren, setDisplayChildren] = useState(children);
  const [phase, setPhase] = useState<'enter' | 'visible' | 'exit'>('visible');
  const prevKeyRef = useRef(stepKey);
  // Evaluated lazily inside useEffect — safe for SSR (no window access at module level)
  const prefersReducedRef = useRef<boolean | null>(null);

  useEffect(() => {
    if (stepKey === prevKeyRef.current) return;
    prevKeyRef.current = stepKey;

    // Lazily resolve prefers-reduced-motion on first transition (client-only)
    if (prefersReducedRef.current === null) {
      prefersReducedRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    // Instant swap when user prefers reduced motion
    if (prefersReducedRef.current) {
      setDisplayKey(stepKey);
      setDisplayChildren(children);
      setPhase('visible');
      return;
    }

    // Phase 1: exit (slide out current content)
    setPhase('exit');

    const exitTimer = setTimeout(() => {
      // Phase 2: swap content, start enter (slide in from opposite side)
      setDisplayKey(stepKey);
      setDisplayChildren(children);
      setPhase('enter');

      // Phase 3: settle to visible (next frame so CSS picks up the enter class first)
      const enterTimer = requestAnimationFrame(() => {
        requestAnimationFrame(() => setPhase('visible'));
      });

      return () => cancelAnimationFrame(enterTimer);
    }, 120); // exit duration matches transition-duration below

    return () => clearTimeout(exitTimer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepKey]);

  // Keep children in sync when the key hasn't changed (e.g. prop updates within same step)
  useEffect(() => {
    if (stepKey === displayKey) {
      setDisplayChildren(children);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [children]);

  return (
    <div className="overflow-hidden">
      <div
        key={displayKey}
        className={`transition-all duration-[120ms] ease-out ${translateClass(phase, direction)}`}
      >
        {displayChildren}
      </div>
    </div>
  );
}
