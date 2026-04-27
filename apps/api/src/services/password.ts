import { scrypt, randomBytes, timingSafeEqual, createHash, ScryptOptions } from 'crypto';
import { promisify } from 'util';

const scryptAsync = promisify(scrypt) as (
  password: string | Buffer,
  salt: string | Buffer,
  keylen: number,
  options: ScryptOptions,
) => Promise<Buffer>;
const SCRYPT_KEYLEN = 64;
const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1 };

/**
 * Returns true when the stored hash looks like a raw SHA-256 hex digest
 * (64 lowercase hex chars, no prefix).
 */
export function isLegacyHash(hash: string): boolean {
  return /^[0-9a-f]{64}$/.test(hash);
}

/**
 * Hash a password with scrypt. Format: `scrypt:<salt_hex>:<hash_hex>`
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const hash = (await scryptAsync(password, salt, SCRYPT_KEYLEN, SCRYPT_PARAMS)) as Buffer;
  return `scrypt:${salt}:${hash.toString('hex')}`;
}

/**
 * Verify a password against a stored hash.
 * Handles both new scrypt hashes and legacy SHA-256 hashes for migration.
 */
export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  if (storedHash.startsWith('scrypt:')) {
    const parts = storedHash.split(':');
    if (parts.length !== 3) return false;
    const [, salt, hexHash] = parts;

    let derived: Buffer;
    try {
      derived = (await scryptAsync(password, salt, SCRYPT_KEYLEN, SCRYPT_PARAMS)) as Buffer;
    } catch {
      return false;
    }

    const stored = Buffer.from(hexHash, 'hex');
    if (derived.length !== stored.length) return false;
    return timingSafeEqual(derived, stored);
  }

  // Legacy SHA-256 fallback for rehash-on-login migration
  if (isLegacyHash(storedHash)) {
    const candidate = createHash('sha256').update(password).digest('hex');
    const candidateBuf = Buffer.from(candidate, 'hex');
    const storedBuf = Buffer.from(storedHash, 'hex');
    if (candidateBuf.length !== storedBuf.length) return false;
    return timingSafeEqual(candidateBuf, storedBuf);
  }

  return false;
}
