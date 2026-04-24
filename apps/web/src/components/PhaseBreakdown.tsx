// SURFACE [S22] — PhaseBreakdown | Criterion addressed: 3
// Business-readable phase labels (spec 6.6). Replaces technical codes.

import { useEffect, useState } from 'react';
import { api } from '@/lib/api/client';
import type { Phase } from '@/lib/api/client';
import { getPhaseLabel } from '@/lib/phaseLabels';

interface PhaseBreakdownProps {
  runId: string;
  runStatus: string;
  phases?: Phase[];  // optional — if provided externally (from useRunMonitoring), skip internal fetch
}

// PHASE_LABELS imported from shared lib (src/lib/phaseLabels.ts) — spec §6.6

const PHASE_DESCRIPTIONS: Record<string, string> = {
  CSV_PARSE:           'Checking format, encoding, and file structure',
  DEDUP:               'Identifying and removing duplicate rows',
  SPLIT:               'Stratified partitioning per chosen strategy',
  PREFILTER_PHASE:     'Eliminating low-information features',
  CANDIDATE_GEN:       'Creating configurations to evaluate',
  PHASE1_SCREENING:    'Lightweight evaluation to eliminate underperformers',
  PHASE2_CONFIRMATION: 'Full validation of the best configurations',
  PHASE3_FINAL:        'Hyperparameter optimisation of the champion model',
  PHASE4_SUBMISSION:   'Artifact generation and quality verification',
};

function formatDuration(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || isNaN(ms)) return '—';
  if (ms < 1000) return `${Math.round(ms)} ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`;
  const minutes = Math.floor(ms / 60_000);
  const seconds = Math.round((ms % 60_000) / 1000);
  return `${minutes}m ${seconds}s`;
}

export function PhaseBreakdown({ runId, runStatus, phases: externalPhases }: PhaseBreakdownProps) {
  const [phases, setPhases] = useState<Phase[]>(externalPhases ?? []);
  const [, setTick] = useState(0);
  const [phasesError, setPhasesError] = useState<string | null>(null);

  useEffect(() => {
    if (externalPhases) {
      setPhases(externalPhases);
      return;
    }

    const fetchPhases = async () => {
      try {
        const data = await api.get<{ phases: Phase[] }>(`/runs/${runId}/phases`);
        setPhases(data.phases ?? []);
        setPhasesError(null);
      } catch {
        setPhasesError('Phase data temporarily unavailable');
      }
    };

    fetchPhases();

    if (runStatus === 'RUNNING' || runStatus === 'QUEUED') {
      const interval = setInterval(fetchPhases, 1500);
      return () => clearInterval(interval);
    }
    return undefined;
  }, [runId, runStatus, externalPhases]);

  // Tick every second to keep elapsed time live
  useEffect(() => {
    if (runStatus !== 'RUNNING') return;
    const interval = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(interval);
  }, [runStatus]);

  if (phasesError) {
    return (
      <div className="bg-error-container rounded-xl p-4">
        <p className="text-sm text-on-error-container">{phasesError}</p>
      </div>
    );
  }

  if (phases.length === 0) return null;

  return (
    <div className="bg-surface-container-low rounded-xl">
      <div className="px-4 py-3">
        <h3 className="text-sm font-semibold text-on-surface-variant">Execution Phases</h3>
      </div>
      <div className="space-y-0.5">
        {phases.map((phase) => {
          const label = getPhaseLabel(phase.phase_code, phase.candidates_count ?? undefined);
          const description = PHASE_DESCRIPTIONS[phase.phase_code];

          let effectiveMs: number | null = phase.duration_ms;
          let phaseProgressPct = 0;

          if (phase.status === 'running' && phase.started_at) {
            effectiveMs = Date.now() - new Date(phase.started_at).getTime();
            phaseProgressPct = phase.estimated_ms && phase.estimated_ms > 0
              ? Math.min(100, (effectiveMs / phase.estimated_ms) * 100)
              : 50;
          } else if (phase.status === 'completed') {
            phaseProgressPct = 100;
          }

          const remainingMs =
            phase.status === 'running' && phase.estimated_ms && effectiveMs !== null
              ? Math.max(0, phase.estimated_ms - effectiveMs)
              : null;

          const dotClass =
            phase.status === 'completed' ? 'bg-tertiary' :
            phase.status === 'running'   ? 'bg-primary animate-pulse' :
            phase.status === 'failed'    ? 'bg-error' :
                                           'bg-on-surface-variant/30';

          return (
            <div key={phase.phase_code} className="px-4 py-3" title={description}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <span aria-hidden="true" className={`inline-block w-2 h-2 rounded-full flex-shrink-0 ${dotClass}`} />
                  <span className="text-sm font-medium text-on-surface">{label}</span>
                </div>
                <div className="text-xs text-on-surface-variant/60 font-mono shrink-0 ml-2">
                  {phase.status === 'completed' && formatDuration(effectiveMs)}
                  {phase.status === 'running' && (
                    <>
                      {formatDuration(effectiveMs)}
                      {phase.estimated_ms ? (
                        <span className="text-on-surface-variant/40"> / ~{formatDuration(phase.estimated_ms)}</span>
                      ) : null}
                      {remainingMs !== null ? (
                        <span className="text-primary"> · {formatDuration(remainingMs)} left</span>
                      ) : null}
                    </>
                  )}
                  {phase.status === 'pending' && phase.estimated_ms ? (
                    <span className="text-on-surface-variant/40">~{formatDuration(phase.estimated_ms)}</span>
                  ) : null}
                </div>
              </div>

              {(phase.status === 'running' || phase.status === 'completed') && (
                <div className="w-full bg-surface-container-high rounded-full h-1.5 overflow-hidden">
                  <div
                    role="progressbar"
                    aria-valuenow={Math.round(phaseProgressPct)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${label} progress`}
                    className={`h-full transition-all duration-500 ${
                      phase.status === 'completed' ? 'bg-tertiary' : 'bg-primary-container'
                    }`}
                    style={{ width: `${phaseProgressPct}%` }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
