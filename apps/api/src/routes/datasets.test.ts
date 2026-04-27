import { beforeEach, describe, expect, it, vi } from 'vitest';

const storageMock = vi.hoisted(() => ({
  put: vi.fn(),
  getStream: vi.fn(),
}));

vi.mock('../db/client', () => ({
  db: {
    query: vi.fn(),
  },
}));

vi.mock('../services/storage-service', () => ({
  getStorageBackend: vi.fn(() => storageMock),
}));

vi.mock('../services/auth-service', () => ({
  getSessionUser: vi.fn(),
}));

vi.mock('../services/authz-service', () => ({
  assertDatasetAccess: vi.fn().mockResolvedValue(undefined),
  AccessDeniedError: class AccessDeniedError extends Error {
    readonly statusCode = 404;
    constructor(msg = 'Not found') { super(msg); this.name = 'AccessDeniedError'; }
  },
}));

vi.mock('../services/dataset-schema-service', () => ({
  readCsvHeaderFromStorage: vi.fn(),
}));

vi.mock('@aramis/config', () => ({
  getApiEnv: vi.fn(() => ({
    MAX_UPLOAD_MB: 1,
  })),
}));

import datasetsRouter from './datasets';
import { db } from '../db/client';
import { getSessionUser } from '../services/auth-service';
import { readCsvHeaderFromStorage } from '../services/dataset-schema-service';

describe('Dataset Routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /', () => {
    it('rejects unauthenticated access to the dataset list', async () => {
      const res = await datasetsRouter.request('/', {
        method: 'GET',
      });

      expect(res.status).toBe(401);
      const data = await res.json() as any;
      expect(data.error.code).toBe('NO_SESSION');
    });

    it('lists datasets when the session is valid', async () => {
      (getSessionUser as any).mockResolvedValueOnce({
        id: 'user-123',
        email: 'user@example.com',
        role: 'admin',
      });
      (db.query as any).mockResolvedValueOnce({
        rows: [
          {
            id: 'dataset-123',
            name: 'Train CSV',
            row_count_estimate: 100,
            column_count_estimate: 5,
            is_demo: false,
            created_at: '2026-04-08T10:00:00Z',
          },
        ],
      });

      const res = await datasetsRouter.request('/', {
        method: 'GET',
        headers: {
          Cookie: 'session=valid-token',
        },
      });

      expect(res.status).toBe(200);
      const data = await res.json() as any;
      expect(data).toEqual([
        {
          id: 'dataset-123',
          name: 'Train CSV',
          rowCount: 100,
          columnCount: 5,
          isDemo: false,
          createdAt: '2026-04-08T10:00:00Z',
        },
      ]);
      expect(getSessionUser).toHaveBeenCalledWith('valid-token');
    });

    it('exposes the explicit demo dataset flag', async () => {
      (getSessionUser as any).mockResolvedValueOnce({
        id: 'user-123',
        email: 'user@example.com',
        role: 'admin',
      });
      (db.query as any).mockResolvedValueOnce({
        rows: [
          {
            id: 'dataset-demo',
            name: 'Customer Churn',
            row_count_estimate: 100,
            column_count_estimate: 5,
            created_at: '2026-04-08T10:00:00Z',
            is_demo: true,
          },
        ],
      });

      const res = await datasetsRouter.request('/', {
        method: 'GET',
        headers: {
          Cookie: 'session=valid-token',
        },
      });

      expect(res.status).toBe(200);
      const data = await res.json() as any;
      expect(data[0].isDemo).toBe(true);
    });
  });

  describe('POST /upload', () => {
    it('rejects files larger than MAX_UPLOAD_MB before storage writes', async () => {
      (getSessionUser as any).mockResolvedValueOnce({
        id: 'user-123',
        email: 'user@example.com',
        role: 'admin',
      });
      const body = new FormData();
      body.append('name', 'Too Large');
      body.append('projectId', 'default');
      body.append(
        'file',
        new File(['x'.repeat(1024 * 1024 + 1)], 'large.csv', { type: 'text/csv' })
      );

      const res = await datasetsRouter.request('/upload', {
        method: 'POST',
        headers: {
          Cookie: 'session=valid-token',
        },
        body,
      });

      expect(res.status).toBe(413);
      const data = await res.json() as any;
      expect(data.error.code).toBe('FILE_TOO_LARGE');
      expect(storageMock.put).not.toHaveBeenCalled();
      expect(db.query).not.toHaveBeenCalled();
    });

    it('accepts csv uploads when the extension is correct but the mime type is generic', async () => {
      (getSessionUser as any).mockResolvedValueOnce({
        id: 'user-123',
        email: 'user@example.com',
        role: 'admin',
      });
      storageMock.put.mockResolvedValueOnce(undefined);
      (db.query as any)
        .mockResolvedValueOnce({
          rows: [{ id: 'project-123' }],
        })
        .mockResolvedValueOnce({
          rows: [
            {
              id: 'dataset-123',
              name: 'Generic CSV',
              storage_key: 'datasets/dataset-123.csv',
            },
          ],
        });

      const body = new FormData();
      body.append('name', 'Generic CSV');
      body.append('projectId', 'default');
      body.append(
        'file',
        new File(['target,feature\n1,2\n'], 'generic.csv', { type: 'application/octet-stream' })
      );

      const res = await datasetsRouter.request('/upload', {
        method: 'POST',
        headers: {
          Cookie: 'session=valid-token',
        },
        body,
      });

      expect(res.status).toBe(201);
      const data = await res.json() as any;
      expect(data.id).toBe('dataset-123');
      expect(storageMock.put).toHaveBeenCalledTimes(1);
    });
  });

  describe('GET /:id/schema', () => {
    it('rejects unauthenticated access to the dataset schema', async () => {
      const res = await datasetsRouter.request('/dataset-123/schema', {
        method: 'GET',
      });

      expect(res.status).toBe(401);
      const data = await res.json() as any;
      expect(data.error.code).toBe('NO_SESSION');
    });

    it('returns the parsed dataset columns when the session is valid', async () => {
      (getSessionUser as any).mockResolvedValueOnce({
        id: 'user-123',
        email: 'user@example.com',
        role: 'admin',
      });
      (db.query as any).mockResolvedValueOnce({
        rows: [
          {
            id: 'dataset-123',
            name: 'Train CSV',
            storage_key: 'datasets/dataset-123.csv',
          },
        ],
      });
      (readCsvHeaderFromStorage as any).mockResolvedValueOnce([
        'target',
        'feature_a',
        'feature_b',
      ]);

      const res = await datasetsRouter.request('/dataset-123/schema', {
        method: 'GET',
        headers: {
          Cookie: 'session=valid-token',
        },
      });

      expect(res.status).toBe(200);
      const data = await res.json() as any;
      expect(data).toEqual({
        id: 'dataset-123',
        name: 'Train CSV',
        columns: ['target', 'feature_a', 'feature_b'],
      });
    });
  });
});
