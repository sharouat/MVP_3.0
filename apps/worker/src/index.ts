/**
 * ARAMIS Worker - Background Job Processor
 * Responsibilities: Execute ARAMIS CLI, track progress, upload artefacts, update run state
 */

// Load the worker's own .env explicitly so it can't be shadowed by a parent
// process that set an empty ARAMIS_BINARY_PATH (e.g. a repo-root .env.local).
// turbo runs this package with cwd = apps/worker, so .env resolves correctly.
import { config as loadDotenv } from 'dotenv';
import { existsSync } from 'fs';
import { resolve } from 'path';

loadDotenv({ path: resolve(process.cwd(), '.env'), override: true });

import { getWorkerEnv } from '@aramis/config';
import { startWorker } from './job-processor';

const env = getWorkerEnv();

console.log(`Starting ARAMIS worker...`);
console.log(`Database URL: ${env.DATABASE_URL.split('@')[1]}`); // Mask credentials
console.log(`Poll interval: ${env.WORKER_POLL_INTERVAL_MS}ms`);
console.log(`Concurrency: ${env.WORKER_CONCURRENCY}`);
console.log(`Work directory: ${env.RUN_WORKDIR}`);
console.log(`ARAMIS binary: ${env.ARAMIS_BINARY_PATH || '(not set)'}`);

// Loudly warn if the binary is missing — otherwise the executor will silently
// fall back to mock mode and runs will complete in milliseconds with fake data.
if (!env.ARAMIS_BINARY_PATH) {
  console.warn('⚠️  ARAMIS_BINARY_PATH is not set — worker will run in MOCK MODE (instant fake completions).');
} else if (!existsSync(env.ARAMIS_BINARY_PATH)) {
  console.warn(`⚠️  ARAMIS binary not found at "${env.ARAMIS_BINARY_PATH}" — worker will run in MOCK MODE (instant fake completions).`);
} else {
  console.log(`✓ ARAMIS binary found — real execution mode.`);
}

// Start the job processing loop
startWorker(env.WORKER_POLL_INTERVAL_MS).catch((err) => {
  console.error('Worker failed:', err);
  process.exit(1);
});
