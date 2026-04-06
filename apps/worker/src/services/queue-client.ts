/**
 * Queue Client
 * Connects to API database queue for worker
 */

export interface QueuedJob {
  id: string;
  run_id: string;
  status: 'pending' | 'started' | 'completed' | 'failed';
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
  error_code: string | null;
  error_message: string | null;
}

/**
 * Get next queued job (stub - will use HTTP to API)
 */
export async function getQueuedJob(): Promise<QueuedJob | null> {
  // TODO: Call API to get next job from queue
  // GET /api/queue/next
  throw new Error('Queue client not implemented yet');
}

/**
 * Mark job as started
 */
export async function markJobStarted(jobId: string): Promise<QueuedJob> {
  // TODO: Call API to mark job as started
  // PATCH /api/queue/{jobId}/started
  throw new Error('Queue client not implemented yet');
}

/**
 * Mark job as completed
 */
export async function markJobCompleted(jobId: string): Promise<QueuedJob> {
  // TODO: Call API to mark job as completed
  // PATCH /api/queue/{jobId}/completed
  throw new Error('Queue client not implemented yet');
}

/**
 * Mark job as failed
 */
export async function markJobFailed(
  jobId: string,
  errorCode: string,
  errorMessage: string
): Promise<QueuedJob> {
  // TODO: Call API to mark job as failed
  // PATCH /api/queue/{jobId}/failed
  throw new Error('Queue client not implemented yet');
}
