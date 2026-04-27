import { db } from '../db/client';

/**
 * Thrown when a user attempts to access a resource they do not own or that does not exist.
 * Always 404 — never 403 — to prevent resource ID enumeration.
 */
export class AccessDeniedError extends Error {
  readonly statusCode = 404;

  constructor(message = 'Not found') {
    super(message);
    this.name = 'AccessDeniedError';
  }
}

/**
 * Assert that `userId` is a member of the project that owns `runId`.
 * Throws AccessDeniedError (404) when the run does not exist or the user has no access.
 */
export async function assertRunAccess(userId: string, runId: string): Promise<void> {
  const result = await db.query(
    `SELECT r.id
     FROM runs r
     INNER JOIN project_members pm ON r.project_id = pm.project_id
     WHERE r.id = $1 AND pm.user_id = $2
     LIMIT 1`,
    [runId, userId]
  );

  if (result.rows.length === 0) {
    throw new AccessDeniedError('Not found');
  }
}

/**
 * Assert that `userId` is a member of the project that owns `datasetId`.
 * Throws AccessDeniedError (404) when the dataset does not exist or the user has no access.
 */
export async function assertDatasetAccess(userId: string, datasetId: string): Promise<void> {
  const result = await db.query(
    `SELECT d.id
     FROM datasets d
     INNER JOIN project_members pm ON d.project_id = pm.project_id
     WHERE d.id = $1 AND pm.user_id = $2
     LIMIT 1`,
    [datasetId, userId]
  );

  if (result.rows.length === 0) {
    throw new AccessDeniedError('Not found');
  }
}
