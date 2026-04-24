/**
 * Queue Routes
 * Endpoints for job queue management
 */

import { Hono } from 'hono';
import { getQueuedJob, markJobStarted, markJobCompleted, markJobFailed } from '../services/queue-service';
import { requireWorkerAuth } from '../middleware/auth';

const queueRouter = new Hono();

/**
 * GET /queue/next - Get next pending job (worker endpoint)
 */
queueRouter.get('/next', requireWorkerAuth, async (c) => {
  try {
    const job = await getQueuedJob();

    if (!job) {
      // No jobs available
      return c.body(null, 204);
    }

    return c.json(job, 200);
  } catch (error) {
    console.error('Error getting next job:', error);
    return c.json(
      {
        error: {
          type: 'internal_server_error',
          code: 'QUEUE_FETCH_FAILED',
          message: 'Failed to fetch next job',
          timestamp: new Date().toISOString(),
        },
      },
      500
    );
  }
});

/**
 * PATCH /queue/:id/started - Mark job as started
 */
queueRouter.patch('/:id/started', requireWorkerAuth, async (c) => {
  try {
    const jobId = c.req.param('id')!;

    const job = await markJobStarted(jobId);

    return c.json(job, 200);
  } catch (error) {
    console.error('Error marking job as started:', error);
    return c.json(
      {
        error: {
          type: 'internal_server_error',
          code: 'QUEUE_UPDATE_FAILED',
          message: 'Failed to update job status',
          timestamp: new Date().toISOString(),
        },
      },
      500
    );
  }
});

/**
 * PATCH /queue/:id/completed - Mark job as completed
 */
queueRouter.patch('/:id/completed', requireWorkerAuth, async (c) => {
  try {
    const jobId = c.req.param('id')!;

    const job = await markJobCompleted(jobId);

    return c.json(job, 200);
  } catch (error) {
    console.error('Error marking job as completed:', error);
    return c.json(
      {
        error: {
          type: 'internal_server_error',
          code: 'QUEUE_UPDATE_FAILED',
          message: 'Failed to update job status',
          timestamp: new Date().toISOString(),
        },
      },
      500
    );
  }
});

/**
 * PATCH /queue/:id/failed - Mark job as failed
 */
queueRouter.patch('/:id/failed', requireWorkerAuth, async (c) => {
  try {
    const jobId = c.req.param('id')!;
    const body = (await c.req.json()) as any;

    const job = await markJobFailed(jobId, body.error_code || 'UNKNOWN', body.error_message || '');

    return c.json(job, 200);
  } catch (error) {
    console.error('Error marking job as failed:', error);
    return c.json(
      {
        error: {
          type: 'internal_server_error',
          code: 'QUEUE_UPDATE_FAILED',
          message: 'Failed to update job status',
          timestamp: new Date().toISOString(),
        },
      },
      500
    );
  }
});

export default queueRouter;
