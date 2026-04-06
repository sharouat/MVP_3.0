/**
 * Database Client
 * PostgreSQL connection pool using pg library
 */

import { Pool, PoolClient } from 'pg';
import { getApiEnv } from '@aramis/config';

let pool: Pool | null = null;

export const db = {
  /**
   * Execute a parameterized SQL query
   */
  query: async (sql: string, params?: any[]) => {
    if (!pool) {
      throw new Error('Database not initialized. Call initDatabase() first.');
    }
    return pool.query(sql, params);
  },

  /**
   * Execute a transaction with automatic rollback on error
   */
  transaction: async <T>(
    fn: (client: PoolClient) => Promise<T>
  ): Promise<T> => {
    if (!pool) {
      throw new Error('Database not initialized. Call initDatabase() first.');
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },
};

/**
 * Initialize database connection pool
 */
export async function initDatabase() {
  const env = getApiEnv();

  pool = new Pool({
    connectionString: env.DATABASE_URL,
    // Pool settings for production stability
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
  });

  // Test the connection
  const client = await pool.connect();
  try {
    await client.query('SELECT NOW()');
    console.log('✓ Database connection established');
  } finally {
    client.release();
  }
}

/**
 * Close database connection pool
 */
export async function closeDatabase() {
  if (pool) {
    await pool.end();
    pool = null;
    console.log('Database connection closed');
  }
}
