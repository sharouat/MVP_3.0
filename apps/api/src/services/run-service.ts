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
  testDatasetId: string;
  targetColumn: string;
  idColumn?: string;
  taskType: 'classification' | 'regression';
  metric: string;
  cvStrategy: string;
  modelFamilies: string[];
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
      status,
      created_at,
      updated_at
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW()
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
    JSON.stringify(input.modelFamilies),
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
    modelFamilies: JSON.parse(row.model_families),
    status: row.status,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}
