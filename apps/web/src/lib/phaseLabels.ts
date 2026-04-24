// Shared phase label dictionary — spec §6.6
// Single source of truth used by ProgressBar and PhaseBreakdown.
// Templates may contain {N} which is replaced with the candidate count when available.

export const PHASE_LABELS: Record<string, string> = {
  CSV_PARSE:           'Reading and validating data',
  DEDUP:               'Cleaning duplicate rows',
  SPLIT:               'Preparing train / test sets',
  PREFILTER_PHASE:     'Analysing relevant features',
  CANDIDATE_GEN:       'Generating candidate configurations',
  PHASE1_SCREENING:    'Quick evaluation — {N} candidates screened',
  PHASE2_CONFIRMATION: 'Deep selection - {N} top candidates passed Phase 2',
  PHASE3_FINAL:        'Final tuning — champion designated',
  PHASE4_SUBMISSION:   'Validation and packaging of results',
};

/** Graceful fallback for unknown phase codes: strip underscores + title-case */
export function fallbackLabel(code: string): string {
  return code
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Returns the human-readable label for a phase code, with optional {N} interpolation.
 * If `n` is provided and the template contains {N}, it is replaced with the formatted number.
 * If `n` is absent but the template contains {N}, '…' is shown as a graceful placeholder.
 */
export function getPhaseLabel(code: string, n?: number): string {
  const template = PHASE_LABELS[code] ?? fallbackLabel(code);
  if (!template.includes('{N}')) return template;
  return template.replace('{N}', n != null ? n.toLocaleString() : '…');
}
