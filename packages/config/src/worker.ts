import { z } from 'zod';
import { validateEnv } from './index';

/**
 * Worker environment validation
 */

export const WorkerEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z.string().url('Invalid database URL'),
  API_BASE_URL: z.string().url('Invalid API base URL').default('http://localhost:3001'),
  WORKER_API_TOKEN: z.string().min(1, 'WORKER_API_TOKEN must be set — no default allowed'),
  R2_ENDPOINT: z.string().url('Invalid R2 endpoint').optional(),
  R2_BUCKET: z.string().optional(),
  R2_ACCESS_KEY_ID: z.string().optional(),
  R2_SECRET_ACCESS_KEY: z.string().optional(),
  ARAMIS_BINARY_PATH: z.string().default(''),
  WORKER_POLL_INTERVAL_MS: z.string().default('5000').transform(Number).pipe(z.number().int().positive()),
  WORKER_CONCURRENCY: z.string().default('1').transform(Number).pipe(z.number().int().min(1)),
  RUN_WORKDIR: z.string().default('/tmp/aramis-runs'),
  MAX_RUN_WALLCLOCK_MINUTES: z.string().default('1440').transform(Number).pipe(z.number().int().positive()),
  MAX_RUN_RAM_MB: z.string().default('4096').transform(Number).pipe(z.number().int().positive()),
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug']).default('info'),
});

export type WorkerEnv = z.infer<typeof WorkerEnvSchema>;

let cachedWorkerEnv: WorkerEnv | null = null;

export function getWorkerEnv(): WorkerEnv {
  if (!cachedWorkerEnv) {
    cachedWorkerEnv = validateEnv(WorkerEnvSchema, process.env) as WorkerEnv;
  }
  return cachedWorkerEnv;
}
