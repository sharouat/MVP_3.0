import { z } from 'zod';

/**
 * Web/Frontend environment - client-side only
 * All variables must be prefixed with NEXT_PUBLIC_ to be exposed to the browser
 */

export const WebEnvSchema = z.object({
  NEXT_PUBLIC_API_BASE_URL: z.string().url('Invalid API base URL'),
  NEXT_PUBLIC_APP_NAME: z.string().default('ARAMIS'),
  NEXT_PUBLIC_ENV: z.enum(['development', 'staging', 'production']).default('development'),
});

export type WebEnv = z.infer<typeof WebEnvSchema>;

/**
 * Get frontend environment from browser globals
 */
export function getWebEnv(): Partial<WebEnv> {
  if (typeof window === 'undefined') {
    return {};
  }

  return {
    NEXT_PUBLIC_API_BASE_URL: (window as any).__ENV?.NEXT_PUBLIC_API_BASE_URL,
    NEXT_PUBLIC_APP_NAME: (window as any).__ENV?.NEXT_PUBLIC_APP_NAME,
    NEXT_PUBLIC_ENV: (window as any).__ENV?.NEXT_PUBLIC_ENV,
  };
}

/**
 * Validate web environment variables
 */
export function validateWebEnv(env: Record<string, string | undefined>): WebEnv {
  const result = WebEnvSchema.safeParse(env);

  if (!result.success) {
    const errors = result.error.flatten();
    console.error('Web environment validation failed:');
    Object.entries(errors.fieldErrors).forEach(([key, messages]) => {
      console.error(`  ${key}: ${messages?.join(', ')}`);
    });
    throw new Error('Invalid web environment');
  }

  return result.data;
}
