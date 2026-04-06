/**
 * Database Client
 * PostgreSQL connection for ARAMIS API
 * Uses pg library for production, supports mock in tests via vitest
 */

import { getApiEnv } from '@aramis/config';

// Placeholder - will be replaced with real pg client in production
// For now, this is a stub that allows tests to mock it
export const db = {
  query: async (sql: string, params?: any[]) => {
    throw new Error('Database client not implemented yet. Use mocks in tests.');
  },
  transaction: async (fn: () => Promise<any>) => {
    throw new Error('Database client not implemented yet. Use mocks in tests.');
  },
};

/**
 * Initialize database connection (to be called on server startup)
 */
export async function initDatabase() {
  const env = getApiEnv();
  console.log('Database URL configured:', env.DATABASE_URL.substring(0, 20) + '...');
  // TODO: Implement actual database connection
}
