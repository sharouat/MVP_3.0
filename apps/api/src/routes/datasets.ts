/**
 * Dataset Routes
 * POST /datasets/upload - Upload CSV dataset
 * GET /datasets/:id/download - Download dataset CSV
 */

import { Hono } from 'hono';
import { stream } from 'hono/streaming';
import { randomUUID } from 'crypto';
import { getApiEnv } from '@aramis/config';
import {
  formatDatasetUploadLimitLabel,
  isCsvUploadCandidate,
} from '@aramis/shared';
import { getStorageBackend } from '../services/storage-service';
import { db } from '../db/client';
import { requireAuth, requireAuthOrWorker } from '../middleware/auth';
import { assertDatasetAccess, AccessDeniedError } from '../services/authz-service';
import type { User } from '../services/auth-service';
import { readCsvHeaderFromStorage, readCsvPreviewFromStorage } from '../services/dataset-schema-service';

const datasetsRouter = new Hono<{ Variables: { user: User } }>();
const storage = getStorageBackend();

/**
 * GET / - List all datasets
 */
datasetsRouter.get('/', requireAuth, async (c) => {
  try {
    const result = await db.query(
      `SELECT id, name, row_count_estimate, column_count_estimate, is_demo, created_at
       FROM datasets
       ORDER BY created_at DESC
       LIMIT 100`
    );

    return c.json(
      result.rows.map((row: any) => ({
        id: row.id,
        name: row.name,
        rowCount: row.row_count_estimate,
        columnCount: row.column_count_estimate,
        isDemo: row.is_demo === true,
        createdAt: row.created_at,
      })),
      200
    );
  } catch (error) {
    console.error('Error listing datasets:', error);
    return c.json(
      {
        error: {
          type: 'internal_server_error',
          code: 'LIST_FAILED',
          message: 'Failed to list datasets',
          timestamp: new Date().toISOString(),
        },
      },
      500
    );
  }
});

/**
 * GET /:id/schema - Return the parsed CSV header for an existing dataset
 */
datasetsRouter.get('/:id/schema', requireAuth, async (c) => {
  try {
    const datasetId = c.req.param('id')!;
    const user = c.get('user') as User;
    try { await assertDatasetAccess(user.id, datasetId); }
    catch (e) {
      if (e instanceof AccessDeniedError) {
        return c.json({ error: { type: 'not_found', code: 'DATASET_NOT_FOUND', message: 'Dataset not found', timestamp: new Date().toISOString() } }, 404);
      }
      throw e;
    }
    const result = await db.query(
      `SELECT id, name, storage_key
       FROM datasets
       WHERE id = $1
       LIMIT 1`,
      [datasetId]
    );

    if (result.rows.length === 0) {
      return c.json(
        {
          error: {
            type: 'not_found',
            code: 'DATASET_NOT_FOUND',
            message: 'Dataset not found',
            timestamp: new Date().toISOString(),
          },
        },
        404
      );
    }

    const dataset = result.rows[0];
    const includePreview = c.req.query('preview') === 'true';

    if (includePreview) {
      const { columns, rows } = await readCsvPreviewFromStorage(storage, dataset.storage_key, 200);
      return c.json({ id: dataset.id, name: dataset.name, columns, rows }, 200);
    }

    const columns = await readCsvHeaderFromStorage(storage, dataset.storage_key);
    return c.json({ id: dataset.id, name: dataset.name, columns }, 200);
  } catch (error) {
    console.error('Error reading dataset schema:', error);
    return c.json(
      {
        error: {
          type: 'internal_server_error',
          code: 'SCHEMA_FETCH_FAILED',
          message: 'Failed to inspect dataset schema',
          timestamp: new Date().toISOString(),
        },
      },
      500
    );
  }
});

/**
 * POST /upload - Upload a CSV dataset
 */
datasetsRouter.post('/upload', requireAuth, async (c) => {
  try {
    const body = await c.req.parseBody();

    // Extract form fields
    const file = body['file'];
    const name = body['name'];
    const projectSlug = (body['projectId'] || 'default') as string;

    if (!file) {
      return c.json(
        {
          error: {
            type: 'validation_error',
            code: 'MISSING_FILE',
            message: 'No file provided',
            timestamp: new Date().toISOString(),
          },
        },
        400
      );
    }

    if (!name || typeof name !== 'string') {
      return c.json(
        {
          error: {
            type: 'validation_error',
            code: 'MISSING_NAME',
            message: 'Dataset name is required',
            timestamp: new Date().toISOString(),
          },
        },
        400
      );
    }

    const fileArray = Array.isArray(file) ? file[0] : file;
    if (fileArray instanceof File) {
      const maxUploadMb = getApiEnv().MAX_UPLOAD_MB;
      const maxUploadBytes = maxUploadMb * 1024 * 1024;
      if (fileArray.size > maxUploadBytes) {
        return c.json(
          {
            error: {
              type: 'validation_error',
              code: 'FILE_TOO_LARGE',
              message: `File exceeds ${formatDatasetUploadLimitLabel(maxUploadBytes)} limit.`,
              timestamp: new Date().toISOString(),
            },
          },
          413
        );
      }
    }

    // Get project UUID from slug
    const projectResult = await db.query(
      `SELECT id FROM projects WHERE slug = $1 LIMIT 1`,
      [projectSlug]
    );

    let projectId: string;
    if (projectResult.rows.length === 0) {
      // Create default project if it doesn't exist
      const createResult = await db.query(
        `INSERT INTO projects (name, slug)
         VALUES ($1, $2)
         RETURNING id`,
        ['Default Project', projectSlug]
      );
      projectId = createResult.rows[0].id;
    } else {
      projectId = projectResult.rows[0].id;
    }

    // Validate CSV upload contract
    if (fileArray instanceof File) {
      if (!isCsvUploadCandidate({ name: fileArray.name, type: fileArray.type })) {
        return c.json(
          {
            error: {
              type: 'validation_error',
              code: 'INVALID_FILE_TYPE',
              message: 'Only CSV files are supported.',
              timestamp: new Date().toISOString(),
            },
          },
          400
        );
      }

      // Read file buffer
      const buffer = Buffer.from(await fileArray.arrayBuffer());

      // Generate storage key
      const datasetId = randomUUID();
      const storageKey = `datasets/${datasetId}.csv`;

      // Store file
      await storage.put(storageKey, buffer, 'text/csv');

      // Insert into database
      const result = await db.query(
        `INSERT INTO datasets (id, project_id, name, storage_key, row_count_estimate, column_count_estimate)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, name, storage_key`,
        [datasetId, projectId, name, storageKey, 0, 0]
      );

      const dataset = result.rows[0];
      return c.json(
        {
          id: dataset.id,
          name: dataset.name,
          storage_key: dataset.storage_key,
        },
        201
      );
    } else {
      return c.json(
        {
          error: {
            type: 'validation_error',
            code: 'INVALID_FILE',
            message: 'Invalid file format',
            timestamp: new Date().toISOString(),
          },
        },
        400
      );
    }
  } catch (error) {
    console.error('Error uploading dataset:', error);
    return c.json(
      {
        error: {
          type: 'internal_server_error',
          code: 'UPLOAD_FAILED',
          message: 'Failed to upload dataset',
          timestamp: new Date().toISOString(),
        },
      },
      500
    );
  }
});

/**
 * GET /:id/download - Download a dataset
 */
datasetsRouter.get('/:id/download', requireAuthOrWorker, async (c) => {
  try {
    const datasetId = c.req.param('id')!;
    const user = c.get('user') as User | undefined;
    if (user) {
      try { await assertDatasetAccess(user.id, datasetId); }
      catch (e) {
        if (e instanceof AccessDeniedError) {
          return c.json({ error: { type: 'not_found', code: 'DATASET_NOT_FOUND', message: 'Dataset not found', timestamp: new Date().toISOString() } }, 404);
        }
        throw e;
      }
    }

    // Get dataset from database
    const result = await db.query(
      `SELECT id, name, storage_key FROM datasets WHERE id = $1`,
      [datasetId]
    );

    if (result.rows.length === 0) {
      return c.json(
        {
          error: {
            type: 'not_found',
            code: 'DATASET_NOT_FOUND',
            message: 'Dataset not found',
            timestamp: new Date().toISOString(),
          },
        },
        404
      );
    }

    const dataset = result.rows[0];
    const storageKey = dataset.storage_key;

    // Get file stream
    const fileStream = await storage.getStream(storageKey);

    if (!fileStream) {
      return c.json(
        {
          error: {
            type: 'not_found',
            code: 'FILE_NOT_FOUND',
            message: 'Dataset file not found',
            timestamp: new Date().toISOString(),
          },
        },
        404
      );
    }

    // Set response headers
    c.header('Content-Type', 'text/csv');
    c.header('Content-Disposition', `attachment; filename="${dataset.name}.csv"`);

    // Return file stream
    return stream(c, async (streamWriter) => {
      for await (const chunk of fileStream as any) {
        await streamWriter.write(chunk);
      }
    });
  } catch (error) {
    console.error('Error downloading dataset:', error);
    return c.json(
      {
        error: {
          type: 'internal_server_error',
          code: 'DOWNLOAD_FAILED',
          message: 'Failed to download dataset',
          timestamp: new Date().toISOString(),
        },
      },
      500
    );
  }
});

/**
 * DELETE /datasets/:id - Delete a dataset (storage + db row)
 */
datasetsRouter.delete('/:id', requireAuth, async (c) => {
  try {
    const datasetId = c.req.param('id')!;
    const user = c.get('user') as User;
    try { await assertDatasetAccess(user.id, datasetId); }
    catch (e) {
      if (e instanceof AccessDeniedError) {
        return c.json({ error: { type: 'not_found', code: 'DATASET_NOT_FOUND', message: 'Dataset not found', timestamp: new Date().toISOString() } }, 404);
      }
      throw e;
    }

    const result = await db.query(
      `SELECT storage_key FROM datasets WHERE id = $1 LIMIT 1`,
      [datasetId]
    );

    if (result.rows.length === 0) {
      return c.json({ error: { type: 'not_found', code: 'DATASET_NOT_FOUND', message: 'Dataset not found', timestamp: new Date().toISOString() } }, 404);
    }

    const { storage_key } = result.rows[0];

    // Delete from storage before DB row (orphan-safe order)
    try { await storage.delete(storage_key); } catch { /* file may already be gone */ }

    await db.query(`DELETE FROM datasets WHERE id = $1`, [datasetId]);

    return c.json({ deleted: true }, 200);
  } catch (error) {
    console.error('Error deleting dataset:', error);
    return c.json({ error: { type: 'internal_server_error', code: 'DELETE_FAILED', message: 'Failed to delete dataset', timestamp: new Date().toISOString() } }, 500);
  }
});

/**
 * GET /:id - Get a single dataset by ID
 */
datasetsRouter.get('/:id', requireAuth, async (c) => {
  try {
    const datasetId = c.req.param('id');
    const result = await db.query(
      `SELECT id, name, row_count_estimate, column_count_estimate, created_at
       FROM datasets
       WHERE id = $1
       LIMIT 1`,
      [datasetId]
    );

    if (result.rows.length === 0) {
      return c.json(
        {
          error: {
            type: 'not_found',
            code: 'DATASET_NOT_FOUND',
            message: 'Dataset not found',
            timestamp: new Date().toISOString(),
          },
        },
        404
      );
    }

    const row = result.rows[0];
    return c.json(
      {
        id: row.id,
        name: row.name,
        rowCount: row.row_count_estimate,
        columnCount: row.column_count_estimate,
        createdAt: row.created_at,
      },
      200
    );
  } catch (error) {
    console.error('Error fetching dataset:', error);
    return c.json(
      {
        error: {
          type: 'internal_server_error',
          code: 'FETCH_FAILED',
          message: 'Failed to fetch dataset',
          timestamp: new Date().toISOString(),
        },
      },
      500
    );
  }
});

export default datasetsRouter;
