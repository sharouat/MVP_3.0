// SURFACE [S21] — RunTimeline | Criterion addressed: 2, 3
// SVG phase timeline replacing the tab table for RUNNING state (spec 3.5).
'use client';

import type { Phase } from '@/lib/api/client';

const PHASE_SHORT: Record<string, string> = {
  CSV_PARSE:           'Read',
  DEDUP:               'Clean',
  SPLIT:               'Split',
  PREFILTER_PHASE:     'Filter',
  CANDIDATE_GEN:       'Gen.',
  PHASE1_SCREENING:    'Screen',
  PHASE2_CONFIRMATION: 'P2 pass',
  PHASE3_FINAL:        'Final',
  PHASE4_SUBMISSION:   'Deliver',
};

const PHASE_FULL: Record<string, string> = {
  CSV_PARSE:           'Reading and validating data',
  DEDUP:               'Cleaning duplicate rows',
  SPLIT:               'Preparing train / test sets',
  PREFILTER_PHASE:     'Analysing relevant features',
  CANDIDATE_GEN:       'Generating candidate configurations',
  PHASE1_SCREENING:    'Quick evaluation — candidate screening',
  PHASE2_CONFIRMATION: 'Deep selection - top candidates passed Phase 2',
  PHASE3_FINAL:        'Final tuning — champion designated',
  PHASE4_SUBMISSION:   'Validation and packaging of results',
};

function formatDuration(ms: number | null | undefined): string {
  if (!ms || isNaN(ms)) return '';
  if (ms < 1000) return `${Math.round(ms)}ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.floor(ms / 60_000)}m ${Math.round((ms % 60_000) / 1000)}s`;
}

interface RunTimelineProps {
  phases: Phase[];
}

export function RunTimeline({ phases }: RunTimelineProps) {
  if (phases.length === 0) return null;

  return (
    <div className="bg-surface-container-low rounded-xl p-4">
      <h3 className="text-sm font-semibold text-on-surface-variant mb-4">Execution Timeline</h3>

      {/* Horizontal scrollable timeline */}
      <div className="overflow-x-auto">
        <div className="flex items-start gap-0 min-w-max">
          {phases.map((phase, idx) => {
            const isLast = idx === phases.length - 1;
            const short = PHASE_SHORT[phase.phase_code] ?? phase.phase_code.replace(/_/g, ' ');
            const full = PHASE_FULL[phase.phase_code] ?? phase.phase_code.replace(/_/g, ' ');
            const dur = phase.status === 'completed' ? formatDuration(phase.duration_ms) : '';

            const nodeClass =
              phase.status === 'completed'
                ? 'bg-tertiary border-tertiary text-surface'
                : phase.status === 'running'
                  ? 'bg-primary-container border-primary-container text-white animate-pulse'
                  : phase.status === 'failed'
                    ? 'bg-error border-error text-surface'
                    : 'bg-surface-container-high border-outline-variant text-on-surface-variant/40';

            const checkmark =
              phase.status === 'completed' ? '✓' :
              phase.status === 'running'   ? '●' :
              phase.status === 'failed'    ? '✗' : String(idx + 1);

            return (
              <div key={phase.phase_code} className="flex items-start">
                {/* Node + label */}
                <div className="flex flex-col items-center w-16" title={full}>
                  <div
                    aria-hidden="true"
                    className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-xs font-bold ${nodeClass}`}
                  >
                    {checkmark}
                  </div>
                  <span className="text-xs text-on-surface-variant/60 text-center mt-1 leading-tight w-full">
                    {short}
                  </span>
                  {dur && (
                    <span className="text-xs text-tertiary font-mono mt-0.5">{dur}</span>
                  )}
                </div>

                {/* Connector line */}
                {!isLast && (
                  <div className="w-6 mt-3 flex-shrink-0">
                    <div
                      className={`h-0.5 ${
                        phase.status === 'completed' ? 'bg-tertiary/40' : 'bg-surface-container-highest'
                      }`}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
