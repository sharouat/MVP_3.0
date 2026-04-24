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
    const result = await executeRun(job.run_id);

    if (result.success) {
      await markJobCompleted(job.id);
    } else {
      // executeRun swallowed an error and returned { success: false }.
      // If the run was cancelled by the user, the runs table already says
      // CANCELLED and the guards in queue-service prevent overwrite — so
      // markJobFailed is still the correct call to drain queued_jobs.
      const message = result.message || 'Execution failed';
      await markJobFailed(job.id, 'EXECUTION_FAILED', message);
    }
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
