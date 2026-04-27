import { describe, it, expect } from 'vitest';
import { hashPassword, verifyPassword, isLegacyHash } from './password';

describe('password service (scrypt)', () => {
  describe('hashPassword', () => {
    it('produces a scrypt-prefixed hash', async () => {
      const hash = await hashPassword('mypassword');
      expect(hash).toMatch(/^scrypt:/);
    });

    it('produces different hashes for the same password (salt randomness)', async () => {
      const h1 = await hashPassword('same');
      const h2 = await hashPassword('same');
      expect(h1).not.toBe(h2);
    });
  });

  describe('verifyPassword', () => {
    it('verifies a freshly hashed scrypt password', async () => {
      const hash = await hashPassword('correct-horse');
      await expect(verifyPassword('correct-horse', hash)).resolves.toBe(true);
    });

    it('rejects a wrong password against a scrypt hash', async () => {
      const hash = await hashPassword('correct-horse');
      await expect(verifyPassword('wrong-password', hash)).resolves.toBe(false);
    });

    it('verifies a legacy SHA-256 hash (migration path)', async () => {
      // Simulate the SHA-256 hash that was stored before the fix
      const { createHash } = await import('crypto');
      const sha256Hash = createHash('sha256').update('password123').digest('hex');
      await expect(verifyPassword('password123', sha256Hash)).resolves.toBe(true);
    });

    it('rejects a wrong password against a legacy SHA-256 hash', async () => {
      const { createHash } = await import('crypto');
      const sha256Hash = createHash('sha256').update('password123').digest('hex');
      await expect(verifyPassword('wrongpassword', sha256Hash)).resolves.toBe(false);
    });
  });

  describe('isLegacyHash', () => {
    it('identifies a 64-char hex string as legacy SHA-256', () => {
      const sha256 = 'a'.repeat(64);
      expect(isLegacyHash(sha256)).toBe(true);
    });

    it('identifies a scrypt-prefixed hash as NOT legacy', async () => {
      const hash = await hashPassword('test');
      expect(isLegacyHash(hash)).toBe(false);
    });
  });
});
