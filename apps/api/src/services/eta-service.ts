/**
 * ETA Service
 * Estimates run durations based on historical data from eta_history table.
 * Falls back to hardcoded defaults when insufficient history is available.
 */

import { db } from '../db/client';

export interface RunMetadata {
  row_count: number;
  column_count: number;
  task_type: 'classification' | 'regression';
  metric: string;
  model_families: string[];
}

export interface PhaseEstimate {
  phase: string;
  estimated_ms: number;
}

export interface RunEstimate {
  total_ms: number;
  confidence: 'high' | 'medium' | 'low' | 'none';
  phase_estimates: PhaseEstimate[];
  sample_size: number;
}

// Canonical ordered list of ARAMIS phases (must match worker's ARAMIS_PHASES)
export const ARAMIS_PHASES = [
  'CSV_PARSE',
  'DEDUP',
  'SPLIT',
  'PREFILTER_PHASE',
  'CANDIDATE_GEN',
  'PHASE1_SCREENING',
  'PHASE2_CONFIRMATION',
  'PHASE3_FINAL',
  'PHASE4_SUBMISSION',
] as const;

// Hardcoded baseline phase proportions (sum = 1.0)
// Based on typical ARAMIS pipeline distribution
export const PHASE_PROPORTIONS: Record<string, number> = {
  CSV_PARSE: 0.02,
  DEDUP: 0.01,
  SPLIT: 0.01,
  PREFILTER_PHASE: 0.08,
  CANDIDATE_GEN: 0.12,
  PHASE1_SCREENING: 0.25,
  PHASE2_CONFIRMATION: 0.30,
  PHASE3_FINAL: 0.18,
  PHASE4_SUBMISSION: 0.03,
};

/**
 * Baseline duration in ms per row*col unit, as a last-resort estimate
 * Derived from empirical observation on small datasets (~10K rows, 20 cols)
 */
const BASELINE_MS_PER_CELL = 0.5;
const BASELINE_MIN_MS = 30_000; // 30s minimum

/**
 * Estimate run duration and per-phase breakdown
 */
export async function estimateRunDuration(metadata: RunMetadata): Promise<RunEstimate> {
  const { row_count, column_count, task_type } = metadata;

  // Query eta_history for similar runs: same task_type, row_count within ±40%
  const rowMin = Math.floor(row_count * 0.6);
  const rowMax = Math.ceil(row_count * 1.4);

  const sql = `
    SELECT actual_total_duration_ms, phase_durations_json, row_count, column_count
    FROM eta_history
    WHERE task_type = $1
      AND row_count BETWEEN $2 AND $3
    ORDER BY created_at DESC
    LIMIT 20
  `;

  const result = await db.query(sql, [task_type, rowMin, rowMax]);
  const history = result.rows;

  if (history.length >= 5) {
    // HIGH confidence — enough history to average
    return computeFromHistory(history, 'high');
  }

  if (history.length >= 1) {
    // MEDIUM confidence — some history
    return computeFromHistory(history, 'medium');
  }

  // LOW confidence — fallback to baseline formula
  const baselineTotalMs = Math.max(
    BASELINE_MIN_MS,
    row_count * column_count * BASELINE_MS_PER_CELL
  );

  const phase_estimates: PhaseEstimate[] = ARAMIS_PHASES.map((phase) => ({
    phase,
    estimated_ms: Math.round(baselineTotalMs * (PHASE_PROPORTIONS[phase] ?? 0)),
  }));

  return {
    total_ms: Math.round(baselineTotalMs),
    confidence: 'low',
    phase_estimates,
    sample_size: 0,
  };
}

/**
 * Compute estimate from historical data using weighted average
 */
function computeFromHistory(
  history: any[],
  confidence: 'high' | 'medium'
): RunEstimate {
  // Average total duration
  const totalMs =
    history.reduce((sum, row) => sum + Number(row.actual_total_duration_ms || 0), 0) /
    history.length;

  // Aggregate per-phase durations
  const phaseAccum: Record<string, number[]> = {};
  for (const phase of ARAMIS_PHASES) {
    phaseAccum[phase] = [];
  }

  for (const row of history) {
    const phaseDurations = row.phase_durations_json || {};
    for (const phase of ARAMIS_PHASES) {
      const dur = Number(phaseDurations[phase]);
      if (!isNaN(dur) && dur > 0) {
        phaseAccum[phase].push(dur);
      }
    }
  }

  const phase_estimates: PhaseEstimate[] = ARAMIS_PHASES.map((phase) => {
    const durs = phaseAccum[phase];
    if (durs.length > 0) {
      const avg = durs.reduce((a, b) => a + b, 0) / durs.length;
      return { phase, estimated_ms: Math.round(avg) };
    }
    // Fallback to proportion of total
    return {
      phase,
      estimated_ms: Math.round(totalMs * (PHASE_PROPORTIONS[phase] ?? 0)),
    };
  });

  return {
    total_ms: Math.round(totalMs),
    confidence,
    phase_estimates,
    sample_size: history.length,
  };
}

/**
 * Recompute remaining time based on current progress and original estimate
 */
export function computeRemainingMs(
  estimate: RunEstimate,
  completedPhases: string[],
  currentPhase: string | null,
  currentPhaseElapsedMs: number
): number {
  // Phases not yet started
  const futureEstimate = estimate.phase_estimates
    .filter((p) => !completedPhases.includes(p.phase) && p.phase !== currentPhase)
    .reduce((sum, p) => sum + p.estimated_ms, 0);

  // Current phase remaining
  let currentRemaining = 0;
  if (currentPhase) {
    const phaseEst = estimate.phase_estimates.find((p) => p.phase === currentPhase);
    if (phaseEst) {
      currentRemaining = Math.max(0, phaseEst.estimated_ms - currentPhaseElapsedMs);
    }
  }

  return futureEstimate + currentRemaining;
}

/**
 * Persist a completed run's actual durations to eta_history for future calibration
 */
export async function recordRunHistory(
  runId: string,
  metadata: RunMetadata,
  actualTotalMs: number,
  phaseDurationsMs: Record<string, number>
): Promise<void> {
  const sql = `
    INSERT INTO eta_history (
      run_id,
      row_count,
      column_count,
      task_type,
      metric,
      model_families,
      actual_total_duration_ms,
      phase_durations_json
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
  `;

  await db.query(sql, [
    runId,
    metadata.row_count,
    metadata.column_count,
    metadata.task_type,
    metadata.metric,
    metadata.model_families,
    actualTotalMs,
    JSON.stringify(phaseDurationsMs),
  ]);
}
