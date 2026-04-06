/**
 * Environment configuration validation
 * Ensures all required environment variables are present and correctly typed
 */

import { z } from 'zod';

export const validateEnv = (schema: z.ZodSchema, env: Record<string, string | undefined>) => {
  const result = schema.safeParse(env);

  if (!result.success) {
    const errors = result.error.flatten();
    console.error('Environment validation failed:');
    Object.entries(errors.fieldErrors).forEach(([key, messages]) => {
      console.error(`  ${key}: ${messages?.join(', ')}`);
    });
    process.exit(1);
  }

  return result.data;
};

export * from './api.js';
export * from './worker.js';
export * from './web.js';
