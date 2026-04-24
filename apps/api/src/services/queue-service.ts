/**
 * Queue Service
 * Manages job queueing and processing for ARAMIS runs
 */

import { db } from '../db/client';
import { broadcastRunUpdate } from '../routes/updates';

export interface QueuedJob {
  id: string;
  run_id: string;
  status: 'pending' | 'started' | 'completed' | 'failed';
  created_at: Date;
  started_at: Date | null;
  completed_at: Date | null;
  error_code: string | null;
  error_message: string | null;
}

/**
 * Enqueue a run for processing
 */
export async function enqueueRun(runId: string): Promise<QueuedJob> {
  const sql = `
    INSERT INTO queued_jobs (
      run_id,
      status,
      created_at
    ) VALUES (
      $1, $2, NOW()
    )
    RETURNING *
  `;

  const result = await db.query(sql, [runId, 'pending']);
  return rowToJob(result.rows[0]);
}

/**
 * Get the next pending job (FIFO order)
 */
export async function getQueuedJob(): Promise<QueuedJob | null> {
  const sql = `
    SELECT * FROM queued_jobs
    WHERE status = 'pending'
    ORDER BY created_at ASC
    LIMIT 1
  `;

  const result = await db.query(sql);
  if (result.rows.length === 0) {
    return null;
  }

  return rowToJob(result.rows[0]);
}

/**
 * Mark a job as started
 */
export async function markJobStarted(jobId: string): Promise<QueuedJob> {
  const sql = `
    UPDATE queued_jobs
    SET status = 'started', started_at = NOW()
    WHERE id = $1
    RETURNING *
  `;

  const result = await db.query(sql, [jobId]);
  const job = rowToJob(result.rows[0]);

  // Also transition the owning run to RUNNING
  await db.query(
    `UPDATE runs SET status = 'RUNNING', started_at = NOW(), updated_at = NOW() WHERE id = $1`,
    [job.run_id]
  );

  broadcastRunUpdate(job.run_id, { type: 'status', run: { id: job.run_id, status: 'RUNNING' } });

  return job;
}

/**
 * Mark a job as completed
 */
export async function markJobCompleted(jobId: string): Promise<QueuedJob> {
  const sql = `
    UPDATE queued_jobs
    SET status = 'completed', completed_at = NOW()
    WHERE id = $1
    RETURNING *
  `;

  const result = await db.query(sql, [jobId]);
  const job = rowToJob(result.rows[0]);

  // Only advance to COMPLETED if the run wasn't already cancelled mid-execution
  const updated = await db.query(
    `UPDATE runs SET status = 'COMPLETED', finished_at = NOW(), updated_at = NOW()
     WHERE id = $1 AND status != 'CANCELLED'
     RETURNING id`,
    [job.run_id]
  );

  if (updated.rowCount && updated.rowCount > 0) {
    broadcastRunUpdate(job.run_id, {
      type: 'status',
      run: { id: job.run_id, status: 'COMPLETED', progress_percent: 100, eta_remaining_seconds: 0 },
    });
  }

  return job;
}

/**
 * Mark a job as failed with error details
 */
export async function markJobFailed(
  jobId: string,
  errorCode: string,
  errorMessage: string
): Promise<QueuedJob> {
  const sql = `
    UPDATE queued_jobs
    SET status = 'failed', completed_at = NOW(), error_code = $2, error_message = $3
    WHERE id = $1
    RETURNING *
  `;

  const result = await db.query(sql, [jobId, errorCode, errorMessage]);
  const job = rowToJob(result.rows[0]);

  // Don't overwrite a CANCELLED run with FAILED
  const updated = await db.query(
    `UPDATE runs SET status = 'FAILED', finished_at = NOW(), updated_at = NOW(), error_code = $2, error_message = $3
     WHERE id = $1 AND status != 'CANCELLED'
     RETURNING id`,
    [job.run_id, errorCode, errorMessage]
  );

  if (updated.rowCount && updated.rowCount > 0) {
    broadcastRunUpdate(job.run_id, {
      type: 'status',
      run: { id: job.run_id, status: 'FAILED', error_code: errorCode, error_message: errorMessage },
    });
  }

  return job;
}

/**
 * Convert database row to QueuedJob object
 */
function rowToJob(row: any): QueuedJob {
  return {
    id: row.id,
    run_id: row.run_id,
    status: row.status,
    created_at: new Date(row.created_at),
    started_at: row.started_at ? new Date(row.started_at) : null,
    completed_at: row.completed_at ? new Date(row.completed_at) : null,
    error_code: row.error_code,
    error_message: row.error_message,
  };
}
