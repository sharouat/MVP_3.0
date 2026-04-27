import { z } from 'zod';
import { validateEnv } from './index';

/**
 * API server environment validation
 */

export const ApiEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().default('3001').transform(Number).pipe(z.number().int().positive()),
  DATABASE_URL: z.string().url('Invalid database URL'),
  R2_ENDPOINT: z.string().url('Invalid R2 endpoint').optional(),
  R2_BUCKET: z.string().optional(),
  R2_ACCESS_KEY_ID: z.string().optional(),
  R2_SECRET_ACCESS_KEY: z.string().optional(),
  SESSION_SECRET: z.string().min(32, 'SESSION_SECRET must be at least 32 characters'),
  WORKER_API_TOKEN: z.string().min(1, 'WORKER_API_TOKEN must be set — no default allowed'),
  APP_BASE_URL: z.string().url('Invalid app base URL'),
  WORKER_HEARTBEAT_TTL_SECONDS: z.string().default('300').transform(Number).pipe(z.number().int().positive()),
  MAX_UPLOAD_MB: z.string().default('500').transform(Number).pipe(z.number().int().positive()),
  MAX_RUN_WALLCLOCK_MINUTES: z.string().default('1440').transform(Number).pipe(z.number().int().positive()),
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug']).default('info'),
});

export type ApiEnv = z.infer<typeof ApiEnvSchema>;

let cachedApiEnv: ApiEnv | null = null;

export function getApiEnv(): ApiEnv {
  if (!cachedApiEnv) {
    cachedApiEnv = validateEnv(ApiEnvSchema, process.env) as ApiEnv;
  }
  return cachedApiEnv;
}
