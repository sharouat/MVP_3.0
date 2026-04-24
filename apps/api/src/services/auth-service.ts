/**
 * Authentication Service
 * Database-backed user authentication and session management
 */

import { createHash, randomBytes } from 'crypto';
import { db } from '../db/client';

export interface User {
  id: string;
  email: string;
  role: 'admin' | 'demo_user';
  createdAt: string;
}

interface Session {
  id: string;
  userId: string;
  expiresAt: string;
  createdAt: string;
}

/**
 * Hash password using SHA-256
 */
function hashPassword(password: string): string {
  return createHash('sha256').update(password).digest('hex');
}

/**
 * Seed demo users on application startup
 */
export async function seedDemoUsers(): Promise<void> {
  try {
    const demoEmail = 'demo@aramis.ai';
    const adminEmail = 'admin@aramis.ai';
    const demoPassword = hashPassword('demo123');
    const adminPassword = hashPassword('admin123');

    // Insert demo users (ON CONFLICT DO NOTHING ignores duplicates)
    await db.query(
      `INSERT INTO users (email, password_hash, role)
       VALUES ($1, $2, $3), ($4, $5, $6)
       ON CONFLICT (email) DO NOTHING`,
      [demoEmail, demoPassword, 'demo_user', adminEmail, adminPassword, 'admin']
    );

    // Insert default project
    await db.query(
      `INSERT INTO projects (name, slug)
       VALUES ($1, $2)
       ON CONFLICT (slug) DO NOTHING`,
      ['Default Project', 'default']
    );

    console.log('✓ Demo users seeded');
  } catch (error) {
    // Log but don't fail - users might already exist
    console.warn('Note: Demo users already exist or seeding skipped');
  }
}

/**
 * Seed test datasets on application startup
 */
export async function seedTestDatasets(): Promise<void> {
  try {
    // Get default project ID (create if doesn't exist)
    const projectResult = await db.query(
      `SELECT id FROM projects WHERE slug = 'default' LIMIT 1`
    );

    let projectId: string;
    if (projectResult.rows.length === 0) {
      console.log('[seedTestDatasets] Creating default project...');
      // Create default project
      const createResult = await db.query(
        `INSERT INTO projects (name, slug)
         VALUES ($1, $2)
         RETURNING id`,
        ['Default Project', 'default']
      );
      projectId = createResult.rows[0].id;
      console.log(`[seedTestDatasets] Created project: ${projectId}`);
    } else {
      projectId = projectResult.rows[0].id;
      console.log(`[seedTestDatasets] Found existing project: ${projectId}`);
    }

    // Check if datasets already exist
    const existingResult = await db.query(
      `SELECT id, name FROM datasets WHERE project_id = $1 AND name IN ($2, $3)`,
      [projectId, 'Test Dataset - Train', 'Test Dataset - Test']
    );

    if (existingResult.rows.length > 0) {
      await db.query(
        `UPDATE datasets
         SET is_demo = TRUE
         WHERE project_id = $1
           AND name IN ($2, $3)
           AND storage_key IN ($4, $5)`,
        [projectId, 'Test Dataset - Train', 'Test Dataset - Test', 'test-train.csv', 'test-test.csv']
      );
      console.log(`[seedTestDatasets] Datasets already exist (${existingResult.rows.length}), skipping insertion`);
      existingResult.rows.forEach(row => {
        console.log(`  - ${row.name} (${row.id})`);
      });
    } else {
      // Insert test datasets if they don't exist
      const insertResult = await db.query(
        `INSERT INTO datasets (project_id, name, storage_key, row_count_estimate, column_count_estimate, is_demo)
         VALUES
           ($1, $2, $3, $4, $5, $6),
           ($7, $8, $9, $10, $11, $12)
         RETURNING id, name`,
        [
          projectId, 'Test Dataset - Train', 'test-train.csv', 1000, 10, true,
          projectId, 'Test Dataset - Test', 'test-test.csv', 200, 10, true,
        ]
      );

      console.log(`✓ Test datasets seeded: ${insertResult.rows.length} rows inserted`);
      insertResult.rows.forEach(row => {
        console.log(`  - ${row.name} (${row.id})`);
      });
    }

    // Verify final state
    const verifyResult = await db.query(
      `SELECT id, name FROM datasets WHERE project_id = $1 ORDER BY created_at DESC`,
      [projectId]
    );
    console.log(`[seedTestDatasets] Total datasets in project: ${verifyResult.rows.length}`);
  } catch (error) {
    console.error('Error seeding test datasets:', error);
  }
}

/**
 * Verify user credentials
 */
export async function verifyCredentials(email: string, password: string): Promise<User | null> {
  try {
    const passwordHash = hashPassword(password);

    const result = await db.query(
      `SELECT id, email, role, created_at FROM users
       WHERE email = $1 AND password_hash = $2`,
      [email, passwordHash]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const row = result.rows[0];
    return {
      id: row.id,
      email: row.email,
      role: row.role,
      createdAt: row.created_at,
    };
  } catch (error) {
    console.error('Error verifying credentials:', error);
    throw error;
  }
}

/**
 * Create a session for a user
 */
export async function createSession(userId: string): Promise<string> {
  try {
    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(); // 7 days

    await db.query(
      `INSERT INTO sessions (id, user_id, expires_at)
       VALUES ($1, $2, $3)`,
      [token, userId, expiresAt]
    );

    return token;
  } catch (error) {
    console.error('Error creating session:', error);
    throw error;
  }
}

/**
 * Get user associated with a session token
 */
export async function getSessionUser(token: string): Promise<User | null> {
  try {
    const result = await db.query(
      `SELECT u.id, u.email, u.role, u.created_at FROM users u
       INNER JOIN sessions s ON u.id = s.user_id
       WHERE s.id = $1 AND s.expires_at > NOW()`,
      [token]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const row = result.rows[0];
    return {
      id: row.id,
      email: row.email,
      role: row.role,
      createdAt: row.created_at,
    };
  } catch (error) {
    console.error('Error getting session user:', error);
    throw error;
  }
}

/**
 * Delete a session
 */
export async function deleteSession(token: string): Promise<void> {
  try {
    await db.query('DELETE FROM sessions WHERE id = $1', [token]);
  } catch (error) {
    console.error('Error deleting session:', error);
    throw error;
  }
}
