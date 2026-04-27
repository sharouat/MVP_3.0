/**
 * Results Service
 * Stores and retrieves run results, metrics, and artifacts
 */

import { db } from '../db/client';

export interface RunMetrics {
  best_score: number | null;
  baseline_score?: number | null;
  model_scores?: Record<string, number> | null;
  model_stds?: Record<string, number> | null;
  n_train?: number | null;
  n_test?: number | null;
  repro_seed?: number | null;
  top_features?: Array<{
    rank: number;
    name: string;
    scenario: string;
    delta_cv: number;
    model: string;
  }> | null;
  training_history?: Array<{
    iteration: number;
    score: number;
    std: number;
    phase: string;
  }> | null;
  holdout_score?: number | null;
  phase2_confirmed_count?: number | null;
  phase2_rejected_count?: number | null;
  failed_candidates_count?: number | null;
  diagnostics?: {
    excluded_count: number;
    failures_by_reason: Record<string, number>;
    exclusions_by_reason: Record<string, number>;
  } | null;
  total_duration_ms: number;
  phase_durations: Record<string, number>;
  feature_count: number | null;
  model_count: number | null;
}

export interface Artifact {
  id: string;
  run_id: string;
  artefact_type: string;
  storage_key: string;
  content_type: string;
  size_bytes: number;
  created_at: Date;
  source_phase?: string;
}

/**
 * Store run metrics after ARAMIS execution
 */
export async function storeMetrics(
  runId: string,
  metrics: RunMetrics
): Promise<void> {
  const sql = `
    UPDATE runs
    SET best_score = $2,
        baseline_score = COALESCE($3, baseline_score),
        model_scores = COALESCE($4, model_scores),
        model_stds = COALESCE($5, model_stds),
        n_train = COALESCE($6, n_train),
        n_test = COALESCE($7, n_test),
        repro_seed = COALESCE($8, repro_seed),
        top_features = COALESCE($9, top_features),
        training_history = COALESCE($10, training_history),
        holdout_score = COALESCE($11, holdout_score),
        phase2_confirmed_count = COALESCE($12, phase2_confirmed_count),
        phase2_rejected_count = COALESCE($13, phase2_rejected_count),
        failed_candidates_count = COALESCE($14, failed_candidates_count),
        diagnostics = COALESCE($15, diagnostics),
        updated_at = NOW()
    WHERE id = $1
  `;

  await db.query(sql, [
    runId,
    metrics.best_score,
    metrics.baseline_score ?? null,
    metrics.model_scores ? JSON.stringify(metrics.model_scores) : null,
    metrics.model_stds ? JSON.stringify(metrics.model_stds) : null,
    metrics.n_train ?? null,
    metrics.n_test ?? null,
    metrics.repro_seed ?? null,
    metrics.top_features ? JSON.stringify(metrics.top_features) : null,
    metrics.training_history ? JSON.stringify(metrics.training_history) : null,
    metrics.holdout_score ?? null,
    metrics.phase2_confirmed_count ?? null,
    metrics.phase2_rejected_count ?? null,
    metrics.failed_candidates_count ?? null,
    metrics.diagnostics ? JSON.stringify(metrics.diagnostics) : null,
  ]);

}

/**
 * Register an artifact for a run
 */
export async function registerArtifact(
  runId: string,
  artifactType: string,
  storageKey: string,
  contentType: string,
  sizeBytes: number,
  sourcePhase?: string
): Promise<Artifact> {
  const sql = `
    INSERT INTO artefacts (
      run_id,
      artefact_type,
      storage_key,
      content_type,
      size_bytes,
      source_phase,
      created_at
    ) VALUES (
      $1, $2, $3, $4, $5, $6, NOW()
    )
    RETURNING *
  `;

  const result = await db.query(sql, [
    runId,
    artifactType,
    storageKey,
    contentType,
    sizeBytes,
    sourcePhase,
  ]);

  return rowToArtifact(result.rows[0]);
}

/**
 * Get all artifacts for a run
 */
export async function getArtifacts(runId: string): Promise<Artifact[]> {
  const sql = `
    SELECT *
    FROM artefacts
    WHERE run_id = $1
    ORDER BY created_at DESC
  `;

  const result = await db.query(sql, [runId]);
  return result.rows.map(rowToArtifact);
}

/**
 * Get artifacts of a specific type
 */
export async function getArtifactsByType(runId: string, type: string): Promise<Artifact[]> {
  const sql = `
    SELECT *
    FROM artefacts
    WHERE run_id = $1 AND artefact_type = $2
    ORDER BY created_at DESC
  `;

  const result = await db.query(sql, [runId, type]);
  return result.rows.map(rowToArtifact);
}

/**
 * Convert database row to Artifact object
 */
function rowToArtifact(row: any): Artifact {
  return {
    id: row.id,
    run_id: row.run_id,
    artefact_type: row.artefact_type,
    storage_key: row.storage_key,
    content_type: row.content_type,
    size_bytes: row.size_bytes,
    created_at: new Date(row.created_at),
    source_phase: row.source_phase,
  };
}
