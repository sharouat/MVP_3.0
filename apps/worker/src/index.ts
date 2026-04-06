/**
 * ARAMIS Worker - Background Job Processor
 * Responsibilities: Execute ARAMIS CLI, track progress, upload artefacts, update run state
 */

import { getWorkerEnv } from '@aramis/config';
import { startWorker } from './job-processor';

const env = getWorkerEnv();

console.log(`Starting ARAMIS worker...`);
console.log(`Database URL: ${env.DATABASE_URL.split('@')[1]}`); // Mask credentials
console.log(`Poll interval: ${env.WORKER_POLL_INTERVAL_MS}ms`);
console.log(`Concurrency: ${env.WORKER_CONCURRENCY}`);
console.log(`Work directory: ${env.RUN_WORKDIR}`);
console.log(`ARAMIS binary: ${env.ARAMIS_BINARY_PATH}`);

// Start the job processing loop
startWorker(env.WORKER_POLL_INTERVAL_MS).catch((err) => {
  console.error('Worker failed:', err);
  process.exit(1);
});
