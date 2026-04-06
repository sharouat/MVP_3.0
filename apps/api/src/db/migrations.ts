/**
 * Database Migrations
 * Runs all pending migrations on startup
 */

import { readFileSync } from 'fs';
import { resolve } from 'path';
import { db } from './client';

/**
 * Run all migrations
 */
export async function runMigrations(): Promise<void> {
  console.log('Running database migrations...');

  try {
    // Read migration file
    const migrationPath = resolve(__dirname, '../../../infra/sql/migrations/001_init.sql');
    const migrationSQL = readFileSync(migrationPath, 'utf-8');

    // Execute migration
    // Note: Split by ; to handle multiple statements
    const statements = migrationSQL.split(';').filter((stmt) => stmt.trim());

    for (const statement of statements) {
      if (statement.trim()) {
        await db.query(statement.trim());
      }
    }

    console.log('✓ Migrations completed successfully');
  } catch (error) {
    console.error('Migration failed:', error);
    throw error;
  }
}
