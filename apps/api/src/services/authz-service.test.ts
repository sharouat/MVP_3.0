import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../db/client', () => ({
  db: { query: vi.fn() },
}));

import { db } from '../db/client';
import { assertRunAccess, assertDatasetAccess, AccessDeniedError } from './authz-service';

describe('assertRunAccess', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('resolves when the user is a member of the run project', async () => {
    (db.query as any).mockResolvedValueOnce({ rows: [{ id: 'run-123' }] });

    await expect(assertRunAccess('user-1', 'run-123')).resolves.toBeUndefined();
  });

  it('throws AccessDeniedError when run does not exist', async () => {
    (db.query as any).mockResolvedValueOnce({ rows: [] });

    await expect(assertRunAccess('user-1', 'missing-run')).rejects.toThrow(AccessDeniedError);
  });

  it('throws AccessDeniedError when the user is not a member of the run project', async () => {
    (db.query as any).mockResolvedValueOnce({ rows: [] });

    await expect(assertRunAccess('other-user', 'run-123')).rejects.toThrow(AccessDeniedError);
  });

  it('always returns 404-style error, never 403, to prevent ID enumeration', async () => {
    (db.query as any).mockResolvedValueOnce({ rows: [] });

    const err = await assertRunAccess('user-1', 'any-run').catch((e) => e);
    expect(err).toBeInstanceOf(AccessDeniedError);
    expect(err.statusCode).toBe(404);
  });
});

describe('assertDatasetAccess', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('resolves when the user is a member of the dataset project', async () => {
    (db.query as any).mockResolvedValueOnce({ rows: [{ id: 'ds-123' }] });

    await expect(assertDatasetAccess('user-1', 'ds-123')).resolves.toBeUndefined();
  });

  it('throws AccessDeniedError when dataset does not exist or user is not a member', async () => {
    (db.query as any).mockResolvedValueOnce({ rows: [] });

    await expect(assertDatasetAccess('user-1', 'ds-missing')).rejects.toThrow(AccessDeniedError);
  });
});
