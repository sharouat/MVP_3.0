/**
 * Job Processor
 * Polls queue and processes runs
 */

import { getQueuedJob, markJobStarted, markJobCompleted, markJobFailed } from './services/queue-client';
import { executeRun } from './services/run-executor';

/**
 * Process the next queued job
 */
export async function processNextJob(): Promise<void> {
  const job = await getQueuedJob();

  // No jobs available
  if (!job) {
    return;
  }

  try {
    // Mark job as started
    await markJobStarted(job.id);

    // Execute the run
    await executeRun(job.run_id);

    // Mark job as completed
    await markJobCompleted(job.id);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    await markJobFailed(job.id, 'EXECUTION_FAILED', errorMessage);
    throw error;
  }
}

/**
 * Start the job processing loop
 */
export async function startWorker(pollIntervalMs: number = 5000): Promise<void> {
  console.log(`Starting job processor (poll interval: ${pollIntervalMs}ms)`);

  // eslint-disable-next-line no-constant-condition
  while (true) {
    try {
      await processNextJob();
    } catch (error) {
      console.error('Job processing error:', error);
      // Continue to next iteration despite error
    }

    // Wait before polling again
    await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
  }
}
