/**
 * Run Routes
 * POST /create - Create a new run
 * GET /:projectId - List runs for a project
 * GET /:id - Get run details
 */

import { Hono } from 'hono';
import { validateRunParameters } from '../domain/parameter-validation';
import { createRun, getRun, listRuns, updateRunStatus } from '../services/run-service';
import { enqueueRun } from '../services/queue-service';
import { RunStatus } from '@aramis/shared';

const runsRouter = new Hono();

// POST /create - Create a new run
runsRouter.post('/create', async (c) => {
  try {
    const body = await c.req.json();

    // Validate required parameters
    const validation = validateRunParameters(body);
    if (!validation.success) {
      return c.json(
        {
          error: {
            type: 'validation_error',
            code: 'VALIDATION_ERROR',
            message: 'Invalid run parameters',
            errors: validation.errors,
            timestamp: new Date().toISOString(),
          },
        },
        400
      );
    }

    const data = validation.data!;

    // Create the run
    const run = await createRun({
      projectId: '', // Will be set from auth context later
      trainDatasetId: (data as any).train_dataset_id,
      testDatasetId: (data as any).test_dataset_id,
      targetColumn: (data as any).target_column,
      idColumn: (data as any).id_column,
      taskType: (data as any).task_type,
      metric: data.metric,
      cvStrategy: (data as any).cv_strategy,
      modelFamilies: (data as any).model_families,
    });

    // Transition to QUEUED and enqueue the job
    const queuedRun = await updateRunStatus(run.id, RunStatus.QUEUED);
    await enqueueRun(run.id);

    return c.json(
      {
        id: queuedRun.id,
        projectId: queuedRun.projectId,
        trainDatasetId: queuedRun.trainDatasetId,
        testDatasetId: queuedRun.testDatasetId,
        targetColumn: queuedRun.targetColumn,
        idColumn: queuedRun.idColumn,
        taskType: queuedRun.taskType,
        metric: queuedRun.metric,
        cvStrategy: queuedRun.cvStrategy,
        modelFamilies: queuedRun.modelFamilies,
        status: queuedRun.status,
        createdAt: queuedRun.createdAt.toISOString(),
        updatedAt: queuedRun.updatedAt.toISOString(),
      },
      201
    );
  } catch (error) {
    console.error('Error creating run:', error);
    return c.json(
      {
        error: {
          type: 'internal_server_error',
          code: 'RUN_CREATION_FAILED',
          message: 'Failed to create run',
          timestamp: new Date().toISOString(),
        },
      },
      500
    );
  }
});

// GET /:projectId - List runs for a project
runsRouter.get('/:projectId', async (c) => {
  try {
    const projectId = c.req.param('projectId');

    const runs = await listRuns(projectId);

    return c.json(
      {
        projectId,
        runs: runs.map((run) => ({
          id: run.id,
          projectId: run.projectId,
          status: run.status,
          trainDatasetId: run.trainDatasetId,
          testDatasetId: run.testDatasetId,
          targetColumn: run.targetColumn,
          taskType: run.taskType,
          metric: run.metric,
          cvStrategy: run.cvStrategy,
          modelFamilies: run.modelFamilies,
          createdAt: run.createdAt.toISOString(),
          updatedAt: run.updatedAt.toISOString(),
        })),
      },
      200
    );
  } catch (error) {
    console.error('Error listing runs:', error);
    return c.json(
      {
        error: {
          type: 'internal_server_error',
          code: 'RUN_LIST_FAILED',
          message: 'Failed to list runs',
          timestamp: new Date().toISOString(),
        },
      },
      500
    );
  }
});

// GET /:id - Get run details (place after POST to avoid conflicts)
runsRouter.get('/detail/:id', async (c) => {
  try {
    const runId = c.req.param('id');

    const run = await getRun(runId);
    if (!run) {
      return c.json(
        {
          error: {
            type: 'not_found',
            code: 'RUN_NOT_FOUND',
            message: `Run not found: ${runId}`,
            timestamp: new Date().toISOString(),
          },
        },
        404
      );
    }

    return c.json(
      {
        id: run.id,
        projectId: run.projectId,
        trainDatasetId: run.trainDatasetId,
        testDatasetId: run.testDatasetId,
        targetColumn: run.targetColumn,
        idColumn: run.idColumn,
        taskType: run.taskType,
        metric: run.metric,
        cvStrategy: run.cvStrategy,
        modelFamilies: run.modelFamilies,
        status: run.status,
        createdAt: run.createdAt.toISOString(),
        updatedAt: run.updatedAt.toISOString(),
      },
      200
    );
  } catch (error) {
    console.error('Error getting run:', error);
    return c.json(
      {
        error: {
          type: 'internal_server_error',
          code: 'RUN_FETCH_FAILED',
          message: 'Failed to fetch run',
          timestamp: new Date().toISOString(),
        },
      },
      500
    );
  }
});

export default runsRouter;
