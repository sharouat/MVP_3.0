/**
 * Tests: Authentication Service
 * Tests user authentication and session management
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { verifyCredentials, createSession, getSessionUser, deleteSession, seedTestDatasets } from './auth-service';
import { db } from '../db/client';

// Mock the database
vi.mock('../db/client', () => ({
  db: {
    query: vi.fn(),
  },
}));

describe('Authentication Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('verifyCredentials', () => {
    it('returns user when credentials are correct', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'demo@aramis.ai',
        role: 'demo_user',
        created_at: '2026-04-06T00:00:00Z',
      };

      (db.query as any).mockResolvedValueOnce({
        rows: [mockUser],
      });

      const result = await verifyCredentials('demo@aramis.ai', 'demo123');

      expect(result).not.toBeNull();
      expect(result?.email).toBe('demo@aramis.ai');
      expect(result?.role).toBe('demo_user');
    });

    it('returns null when credentials are incorrect', async () => {
      (db.query as any).mockResolvedValueOnce({
        rows: [],
      });

      const result = await verifyCredentials('demo@aramis.ai', 'wrongpassword');

      expect(result).toBeNull();
    });

    it('throws error when database query fails', async () => {
      (db.query as any).mockRejectedValueOnce(new Error('Database error'));

      await expect(verifyCredentials('demo@aramis.ai', 'demo123')).rejects.toThrow('Database error');
    });
  });

  describe('createSession', () => {
    it('creates and returns a session token', async () => {
      (db.query as any).mockResolvedValueOnce({ rows: [] });

      const token = await createSession('user-123');

      expect(token).toBeTruthy();
      expect(typeof token).toBe('string');
      expect(token.length).toBeGreaterThan(32); // hex of 32 random bytes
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
        email: 'demo@aramis.ai',
        role: 'demo_user',
        created_at: '2026-04-06T00:00:00Z',
      };

      (db.query as any).mockResolvedValueOnce({
        rows: [mockUser],
      });

      const result = await getSessionUser('valid-token');

      expect(result).not.toBeNull();
      expect(result?.id).toBe('user-123');
      expect(result?.email).toBe('demo@aramis.ai');
    });

    it('returns null when session is expired or invalid', async () => {
      (db.query as any).mockResolvedValueOnce({
        rows: [],
      });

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

  describe('seedTestDatasets', () => {
    it('marks existing seeded datasets as demo datasets', async () => {
      const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      try {
        (db.query as any)
          .mockResolvedValueOnce({ rows: [{ id: 'project-123' }] })
          .mockResolvedValueOnce({
            rows: [
              { id: 'train-id', name: 'Test Dataset - Train' },
              { id: 'test-id', name: 'Test Dataset - Test' },
            ],
          })
          .mockResolvedValueOnce({ rows: [] })
          .mockResolvedValueOnce({ rows: [] });

        await seedTestDatasets();

        expect(db.query).toHaveBeenCalledWith(
          expect.stringContaining('SET is_demo = TRUE'),
          ['project-123', 'Test Dataset - Train', 'Test Dataset - Test', 'test-train.csv', 'test-test.csv']
        );
      } finally {
        logSpy.mockRestore();
      }
    });
  });
});
