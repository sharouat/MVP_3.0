import { describe, it, expect, beforeEach, vi } from 'vitest';
import { verifyCredentials, createSession, getSessionUser, deleteSession } from './auth-service';
import { db } from '../db/client';

vi.mock('../db/client', () => ({
  db: {
    query: vi.fn(),
  },
}));

// Mock password service to keep tests synchronous and independent of scrypt cost
vi.mock('./password', () => ({
  hashPassword: vi.fn().mockResolvedValue('scrypt:fakesalt:fakehash'),
  verifyPassword: vi.fn().mockResolvedValue(true),
  isLegacyHash: vi.fn().mockReturnValue(false),
}));

import { verifyPassword, isLegacyHash, hashPassword } from './password';

describe('Authentication Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('verifyCredentials', () => {
    it('returns user when credentials are correct', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'user@example.com',
        role: 'admin',
        password_hash: 'scrypt:fakesalt:fakehash',
        password_scheme: 'scrypt',
        created_at: '2026-04-06T00:00:00Z',
      };

      (db.query as any).mockResolvedValueOnce({ rows: [mockUser] });
      vi.mocked(verifyPassword).mockResolvedValueOnce(true);
      vi.mocked(isLegacyHash).mockReturnValueOnce(false);

      const result = await verifyCredentials('user@example.com', 'password123');

      expect(result).not.toBeNull();
      expect(result?.email).toBe('user@example.com');
      expect(result?.role).toBe('admin');
    });

    it('returns null when password does not match', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'user@example.com',
        role: 'admin',
        password_hash: 'scrypt:fakesalt:fakehash',
        password_scheme: 'scrypt',
        created_at: '2026-04-06T00:00:00Z',
      };

      (db.query as any).mockResolvedValueOnce({ rows: [mockUser] });
      vi.mocked(verifyPassword).mockResolvedValueOnce(false);

      const result = await verifyCredentials('user@example.com', 'wrongpassword');

      expect(result).toBeNull();
    });

    it('returns null when user does not exist', async () => {
      (db.query as any).mockResolvedValueOnce({ rows: [] });

      const result = await verifyCredentials('nobody@example.com', 'password');

      expect(result).toBeNull();
    });

    it('rehashes legacy SHA-256 password to scrypt on successful login', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'user@example.com',
        role: 'admin',
        password_hash: 'a'.repeat(64), // SHA-256 hex
        password_scheme: 'sha256',
        created_at: '2026-04-06T00:00:00Z',
      };

      (db.query as any)
        .mockResolvedValueOnce({ rows: [mockUser] })  // SELECT
        .mockResolvedValueOnce({ rows: [] });          // UPDATE (rehash)

      vi.mocked(verifyPassword).mockResolvedValueOnce(true);
      vi.mocked(isLegacyHash).mockReturnValueOnce(true); // trigger rehash
      vi.mocked(hashPassword).mockResolvedValueOnce('scrypt:newsalt:newhash');

      await verifyCredentials('user@example.com', 'password123');

      // Should have called UPDATE to upgrade the hash
      expect(db.query).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE users SET password_hash'),
        expect.arrayContaining(['scrypt:newsalt:newhash', 'user-123'])
      );
    });

    it('throws error when database query fails', async () => {
      (db.query as any).mockRejectedValueOnce(new Error('Database error'));

      await expect(verifyCredentials('user@example.com', 'password123')).rejects.toThrow('Database error');
    });
  });

  describe('createSession', () => {
    it('creates and returns a session token', async () => {
      (db.query as any).mockResolvedValueOnce({ rows: [] });

      const token = await createSession('user-123');

      expect(token).toBeTruthy();
      expect(typeof token).toBe('string');
      expect(token.length).toBeGreaterThan(32);
    });

    it('calls database with correct parameters', async () => {
      (db.query as any).mockResolvedValueOnce({ rows: [] });

      const userId = 'user-123';
      await createSession(userId);

      expect(db.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO sessions'),
        expect.arrayContaining([userId])
      );
    });

    it('throws error when database insert fails', async () => {
      (db.query as any).mockRejectedValueOnce(new Error('Insert failed'));

      await expect(createSession('user-123')).rejects.toThrow('Insert failed');
    });
  });

  describe('getSessionUser', () => {
    it('returns user when session is valid', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'user@example.com',
        role: 'admin',
        created_at: '2026-04-06T00:00:00Z',
      };

      (db.query as any).mockResolvedValueOnce({ rows: [mockUser] });

      const result = await getSessionUser('valid-token');

      expect(result).not.toBeNull();
      expect(result?.id).toBe('user-123');
      expect(result?.email).toBe('user@example.com');
    });

    it('returns null when session is expired or invalid', async () => {
      (db.query as any).mockResolvedValueOnce({ rows: [] });

      const result = await getSessionUser('invalid-token');

      expect(result).toBeNull();
    });

    it('throws error when database query fails', async () => {
      (db.query as any).mockRejectedValueOnce(new Error('Query error'));

      await expect(getSessionUser('token')).rejects.toThrow('Query error');
    });
  });

  describe('deleteSession', () => {
    it('deletes a session', async () => {
      (db.query as any).mockResolvedValueOnce({ rows: [] });

      await deleteSession('token-123');

      expect(db.query).toHaveBeenCalledWith('DELETE FROM sessions WHERE id = $1', ['token-123']);
    });

    it('throws error when database delete fails', async () => {
      (db.query as any).mockRejectedValueOnce(new Error('Delete failed'));

      await expect(deleteSession('token-123')).rejects.toThrow('Delete failed');
    });
  });
});
