/**
 * Run Step Service
 * Tracks run execution steps and logs events
 */

import { db } from '../db/client';

export interface RunStep {
  id: string;
  run_id: string;
  phase_code: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped';
  created_at: Date;
  started_at: Date | null;
  finished_at: Date | null;
  duration_ms: number | null;
}

export interface RunEvent {
  id: string;
  run_id: string;
  event_type: string;
  message: string;
  created_at: Date;
}

/**
 * Create a new run step
 */
export async function createRunStep(
  runId: string,
  phaseCode: string
): Promise<RunStep> {
  const sql = `
    INSERT INTO run_steps (
      run_id,
      phase_code,
      status,
      created_at
    ) VALUES (
      $1, $2, 'pending', NOW()
    )
    RETURNING *
  `;

  const result = await db.query(sql, [runId, phaseCode]);
  return rowToStep(result.rows[0]);
}

/**
 * Update run step status with automatic timestamp handling
 */
export async function updateStepStatus(
  stepId: string,
  status: 'running' | 'completed' | 'failed' | 'skipped'
): Promise<RunStep> {
  let sql: string;
  const params: any[] = [stepId];

  if (status === 'running') {
    sql = `
      UPDATE run_steps
      SET status = $2, started_at = NOW()
      WHERE id = $1
      RETURNING *
    `;
    params.push(status);
  } else if (status === 'completed') {
    sql = `
      UPDATE run_steps
      SET status = $2, finished_at = NOW(),
          duration_ms = EXTRACT(EPOCH FROM (NOW() - started_at))::int * 1000
      WHERE id = $1
      RETURNING *
    `;
    params.push(status);
  } else {
    sql = `
      UPDATE run_steps
      SET status = $2, finished_at = NOW(),
          duration_ms = EXTRACT(EPOCH FROM (NOW() - started_at))::int * 1000
      WHERE id = $1
      RETURNING *
    `;
    params.push(status);
  }

  const result = await db.query(sql, params);
  return rowToStep(result.rows[0]);
}

/**
 * Log an event for a run
 */
export async function logRunEvent(
  runId: string,
  eventType: string,
  message: string
): Promise<RunEvent> {
  const sql = `
    INSERT INTO run_events (
      run_id,
      event_type,
      message,
      created_at
    ) VALUES (
      $1, $2, $3, NOW()
    )
    RETURNING *
  `;

  const result = await db.query(sql, [runId, eventType, message]);
  return rowToEvent(result.rows[0]);
}

/**
 * Convert database row to RunStep object
 */
function rowToStep(row: any): RunStep {
  return {
    id: row.id,
    run_id: row.run_id,
    phase_code: row.phase_code,
    status: row.status,
    created_at: new Date(row.created_at),
    started_at: row.started_at ? new Date(row.started_at) : null,
    finished_at: row.finished_at ? new Date(row.finished_at) : null,
    duration_ms: row.duration_ms,
  };
}

/**
 * Convert database row to RunEvent object
 */
function rowToEvent(row: any): RunEvent {
  return {
    id: row.id,
    run_id: row.run_id,
    event_type: row.event_type,
    message: row.message,
    created_at: new Date(row.created_at),
  };
}
