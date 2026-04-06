/**
 * Results Service
 * Stores and retrieves run results, metrics, and artifacts
 */

import { db } from '../db/client';

export interface RunMetrics {
  best_score: number | null;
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
        updated_at = NOW()
    WHERE id = $1
  `;

  await db.query(sql, [runId, metrics.best_score]);

  // Store in ETA history for future calibration
  const etaSql = `
    INSERT INTO eta_history (
      run_id,
      row_count,
      column_count,
      task_type,
      metric,
      model_families,
      actual_total_duration_ms,
      phase_durations_json
    )
    SELECT
      $1,
      0, -- Will be updated when we fetch dataset info
      0,
      task_type,
      metric,
      model_families,
      $2,
      $3::jsonb
    FROM runs
    WHERE id = $1
  `;

  await db.query(etaSql, [runId, metrics.total_duration_ms, JSON.stringify(metrics.phase_durations)]);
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
