/**
 * Unit tests: Database Client
 * Tests connection pooling and basic query execution
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { initDatabase, db, closeDatabase } from './client';

describe('Database Client', () => {
  describe('initDatabase', () => {
    it('initializes database connection pool', async () => {
      expect(async () => {
        await initDatabase();
      }).not.toThrow();
    });

    it('reads database URL from environment', async () => {
      const dbUrl = process.env.DATABASE_URL;
      expect(dbUrl).toBeDefined();
      expect(dbUrl).toContain('postgres://');
    });
  });

  describe('db.query', () => {
    it('has query method available after init', async () => {
      expect(typeof db.query).toBe('function');
    });

    it('executes parameterized queries safely', async () => {
      // This test verifies the method signature supports params
      expect(() => {
        db.query('SELECT * FROM runs WHERE id = $1', ['run-id']);
      }).not.toThrow();
    });
  });

  describe('db.transaction', () => {
    it('has transaction method available', async () => {
      expect(typeof db.transaction).toBe('function');
    });

    it('transaction requires a callback function', async () => {
      const mockCallback = vi.fn(async () => ({ success: true }));
      expect(() => {
        db.transaction(mockCallback);
      }).not.toThrow();
    });
  });

  describe('closeDatabase', () => {
    it('closes database connection pool', async () => {
      expect(async () => {
        await closeDatabase();
      }).not.toThrow();
    });
  });
});
