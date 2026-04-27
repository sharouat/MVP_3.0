import { randomBytes } from 'crypto';
import { db } from '../db/client';
import { hashPassword, verifyPassword, isLegacyHash } from './password';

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
 * Verify credentials and return the user.
 * If the stored hash is legacy SHA-256 and the password matches, rehash to scrypt immediately.
 */
export async function verifyCredentials(email: string, password: string): Promise<User | null> {
  try {
    const result = await db.query(
      `SELECT id, email, role, password_hash, password_scheme, created_at
       FROM users
       WHERE email = $1`,
      [email]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const row = result.rows[0];
    const storedHash: string = row.password_hash;

    const valid = await verifyPassword(password, storedHash);
    if (!valid) return null;

    // Rehash-on-login: if the stored hash is still legacy SHA-256, upgrade to scrypt now
    if (isLegacyHash(storedHash)) {
      const newHash = await hashPassword(password);
      await db.query(
        `UPDATE users SET password_hash = $1, password_scheme = 'scrypt' WHERE id = $2`,
        [newHash, row.id]
      );
    }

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

export async function createSession(userId: string): Promise<string> {
  try {
    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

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

export async function deleteSession(token: string): Promise<void> {
  try {
    await db.query('DELETE FROM sessions WHERE id = $1', [token]);
  } catch (error) {
    console.error('Error deleting session:', error);
    throw error;
  }
}
