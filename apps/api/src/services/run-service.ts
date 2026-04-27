/**
 * Run Service
 * Database operations for runs (create, retrieve, list, update)
 */

import { RunStatus } from '@aramis/shared';
import { db } from '../db/client';
import { canTransition } from '../domain/run-state';

export interface CreateRunInput {
  projectId: string;
  trainDatasetId: string;
  testDatasetId: string | null;
  targetColumn: string;
  idColumn?: string;
  taskType: 'classification' | 'regression';
  metric: string;
  cvStrategy: string;
  modelFamilies: string[];
  configSnapshot?: Record<string, unknown>;
}

export interface Run {
  id: string;
  projectId: string;
  trainDatasetId: string;
  testDatasetId: string;
  targetColumn: string;
  idColumn?: string;
  taskType: 'classification' | 'regression';
  metric: string;
  cvStrategy: string;
  modelFamilies: string[];
  status: RunStatus;
  best_score?: number | null;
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
  configSnapshot?: Record<string, unknown> | null;
  startedAt?: Date | null;
  candidatesEvaluated?: number | null;
  trainDatasetName?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Create a new run in CREATED status
 */
export async function createRun(input: CreateRunInput): Promise<Run> {
  const sql = `
    INSERT INTO runs (
      project_id,
      train_dataset_id,
      test_dataset_id,
      target_column,
      id_column,
      task_type,
      metric,
      cv_strategy,
      model_families,
      config_snapshot_json,
      status,
      created_at,
      updated_at
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW(), NOW()
    )
    RETURNING *
  `;

  const result = await db.query(sql, [
    input.projectId,
    input.trainDatasetId,
    input.testDatasetId,
    input.targetColumn,
    input.idColumn || null,
    input.taskType,
    input.metric,
    input.cvStrategy,
    input.modelFamilies,
    input.configSnapshot ? JSON.stringify(input.configSnapshot) : '{}',
    RunStatus.CREATED,
  ]);

  return rowToRun(result.rows[0]);
}

/**
 * Get a run by ID
 */
export async function getRun(runId: string): Promise<Run | null> {
  const sql = 'SELECT * FROM runs WHERE id = $1';
  const result = await db.query(sql, [runId]);

  if (result.rows.length === 0) {
    return null;
  }

  return rowToRun(result.rows[0]);
}

/**
 * List all runs for a project, ordered by creation date descending
 */
export async function listRuns(projectId: string): Promise<Run[]> {
  const sql = `
    SELECT * FROM runs
    WHERE project_id = $1
    ORDER BY created_at DESC
  `;

  const result = await db.query(sql, [projectId]);
  return result.rows.map(rowToRun);
}

/**
 * Update run status with state machine validation
 */
export async function updateRunStatus(runId: string, newStatus: RunStatus): Promise<Run> {
  const run = await getRun(runId);
  if (!run) {
    throw new Error(`Run not found: ${runId}`);
  }

  if (!canTransition(run.status, newStatus)) {
    throw new Error(
      `Invalid state transition: ${run.status} → ${newStatus}`
    );
  }

  const sql = `
    UPDATE runs
    SET status = $1, updated_at = NOW()
    WHERE id = $2
    RETURNING *
  `;

  const result = await db.query(sql, [newStatus, runId]);
  return rowToRun(result.rows[0]);
}

/**
 * List all runs (ordered by creation date, most recent first)
 */
export async function listAllRuns(
  limit: number = 50,
  offset: number = 0
): Promise<{ runs: Run[]; total: number }> {
  const sql = `
    SELECT r.*, d.name AS train_dataset_name, COUNT(*) OVER() AS _total
    FROM runs r
    LEFT JOIN datasets d ON d.id = r.train_dataset_id
    ORDER BY r.created_at DESC
    LIMIT $1 OFFSET $2
  `;

  const result = await db.query(sql, [limit, offset]);
  const total = result.rows.length > 0 ? parseInt(result.rows[0]._total as string, 10) : 0;
  return { runs: result.rows.map(rowToRun), total };
}

/**
 * Cancel a run (transition to CANCELLED status)
 */
export async function cancelRun(runId: string): Promise<Run> {
  const run = await getRun(runId);
  if (!run) {
    throw new Error(`Run not found: ${runId}`);
  }

  // Check if transition is valid
  if (!canTransition(run.status, RunStatus.CANCELLED)) {
    throw new Error(
      `Cannot cancel run in ${run.status} status. Valid cancellable statuses: CREATED, QUEUED, RUNNING`
    );
  }

  const sql = `
    UPDATE runs
    SET status = $1, updated_at = NOW()
    WHERE id = $2
    RETURNING *
  `;

  const result = await db.query(sql, [RunStatus.CANCELLED, runId]);
  return rowToRun(result.rows[0]);
}

/**
 * Delete a run and all related data
 */
export async function deleteRun(runId: string): Promise<void> {
  const run = await getRun(runId);
  if (!run) {
    throw new Error(`Run not found: ${runId}`);
  }

  if (!['COMPLETED', 'FAILED', 'CANCELLED'].includes(run.status)) {
    throw new Error(
      `Cannot delete run in ${run.status} status. Valid deletable statuses: COMPLETED, FAILED, CANCELLED`
    );
  }

  const sql = 'DELETE FROM runs WHERE id = $1';
  await db.query(sql, [runId]);
}

/**
 * Convert database row to Run object
 */
function rowToRun(row: any): Run {
  return {
    id: row.id,
    projectId: row.project_id,
    trainDatasetId: row.train_dataset_id,
    testDatasetId: row.test_dataset_id,
    targetColumn: row.target_column,
    idColumn: row.id_column,
    taskType: row.task_type,
    metric: row.metric,
    cvStrategy: row.cv_strategy,
    modelFamilies: Array.isArray(row.model_families)
      ? row.model_families
      : (typeof row.model_families === 'string' ? JSON.parse(row.model_families) : []),
    status: row.status,
    best_score: row.best_score,
    baseline_score: row.baseline_score,
    model_scores: row.model_scores ?? null,
    model_stds: row.model_stds ?? null,
    n_train: row.n_train ?? null,
    n_test: row.n_test ?? null,
    repro_seed: row.repro_seed ?? null,
    top_features: row.top_features ?? null,
    training_history: row.training_history ?? null,
    holdout_score: row.holdout_score != null ? Number(row.holdout_score) : null,
    phase2_confirmed_count: row.phase2_confirmed_count ?? null,
    phase2_rejected_count: row.phase2_rejected_count ?? null,
    failed_candidates_count: row.failed_candidates_count ?? null,
    diagnostics: row.diagnostics ?? null,
    configSnapshot: row.config_snapshot_json ?? null,
    startedAt: row.started_at ? new Date(row.started_at) : null,
    candidatesEvaluated: row.candidates_evaluated ?? null,
    trainDatasetName: row.train_dataset_name ?? null,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}
