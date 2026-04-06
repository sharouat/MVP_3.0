/**
 * Run Routes
 * POST /create - Create a new run
 * GET /:projectId - List runs for a project
 * GET /detail/:id - Get run details
 * POST /:id/events - Log a run event
 * POST /:id/steps - Create a run step
 * PATCH /:id/steps/:stepId - Update run step status
 */

import { Hono } from 'hono';
import { validateRunParameters } from '../domain/parameter-validation';
import { createRun, getRun, listRuns, updateRunStatus } from '../services/run-service';
import { enqueueRun } from '../services/queue-service';
import { createRunStep, updateStepStatus, logRunEvent } from '../services/run-step-service';
import { getArtifacts, getArtifactsByType, registerArtifact } from '../services/results-service';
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

// POST /:id/events - Log a run event
runsRouter.post('/:id/events', async (c) => {
  try {
    const runId = c.req.param('id');
    const body = await c.req.json();

    const eventType = (body as any).event_type;
    const message = (body as any).message;

    if (!eventType || !message) {
      return c.json(
        {
          error: {
            type: 'validation_error',
            code: 'INVALID_EVENT',
            message: 'Missing event_type or message',
            timestamp: new Date().toISOString(),
          },
        },
        400
      );
    }

    const event = await logRunEvent(runId, eventType, message);

    return c.json(
      {
        id: event.id,
        run_id: event.run_id,
        event_type: event.event_type,
        message: event.message,
        created_at: event.created_at.toISOString(),
      },
      201
    );
  } catch (error) {
    console.error('Error logging event:', error);
    return c.json(
      {
        error: {
          type: 'internal_server_error',
          code: 'EVENT_LOG_FAILED',
          message: 'Failed to log event',
          timestamp: new Date().toISOString(),
        },
      },
      500
    );
  }
});

// POST /:id/steps - Create a run step
runsRouter.post('/:id/steps', async (c) => {
  try {
    const runId = c.req.param('id');
    const body = await c.req.json();

    const phaseCode = (body as any).phase_code;

    if (!phaseCode) {
      return c.json(
        {
          error: {
            type: 'validation_error',
            code: 'INVALID_STEP',
            message: 'Missing phase_code',
            timestamp: new Date().toISOString(),
          },
        },
        400
      );
    }

    const step = await createRunStep(runId, phaseCode);

    return c.json(
      {
        id: step.id,
        run_id: step.run_id,
        phase_code: step.phase_code,
        status: step.status,
        created_at: step.created_at.toISOString(),
        started_at: step.started_at ? step.started_at.toISOString() : null,
        finished_at: step.finished_at ? step.finished_at.toISOString() : null,
        duration_ms: step.duration_ms,
      },
      201
    );
  } catch (error) {
    console.error('Error creating step:', error);
    return c.json(
      {
        error: {
          type: 'internal_server_error',
          code: 'STEP_CREATION_FAILED',
          message: 'Failed to create run step',
          timestamp: new Date().toISOString(),
        },
      },
      500
    );
  }
});

// PATCH /:id/steps/:stepId - Update run step status
runsRouter.patch('/:id/steps/:stepId', async (c) => {
  try {
    const runId = c.req.param('id');
    const stepId = c.req.param('stepId');
    const body = await c.req.json();

    const status = (body as any).status;

    if (!status || !['running', 'completed', 'failed', 'skipped'].includes(status)) {
      return c.json(
        {
          error: {
            type: 'validation_error',
            code: 'INVALID_STATUS',
            message: 'Invalid step status',
            timestamp: new Date().toISOString(),
          },
        },
        400
      );
    }

    const step = await updateStepStatus(stepId, status);

    return c.json(
      {
        id: step.id,
        run_id: step.run_id,
        phase_code: step.phase_code,
        status: step.status,
        created_at: step.created_at.toISOString(),
        started_at: step.started_at ? step.started_at.toISOString() : null,
        finished_at: step.finished_at ? step.finished_at.toISOString() : null,
        duration_ms: step.duration_ms,
      },
      200
    );
  } catch (error) {
    console.error('Error updating step:', error);
    return c.json(
      {
        error: {
          type: 'internal_server_error',
          code: 'STEP_UPDATE_FAILED',
          message: 'Failed to update run step',
          timestamp: new Date().toISOString(),
        },
      },
      500
    );
  }
});

// GET /:id/results - Get run results and metrics
runsRouter.get('/:id/results', async (c) => {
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

    const artifacts = await getArtifacts(runId);

    return c.json(
      {
        id: run.id,
        status: run.status,
        best_score: run.best_score || null,
        created_at: run.createdAt.toISOString(),
        started_at: run.createdAt.toISOString(), // Will update when we track timing
        completed_at: run.updatedAt.toISOString(),
        artifacts: artifacts.map((a) => ({
          id: a.id,
          type: a.artefact_type,
          storage_key: a.storage_key,
          content_type: a.content_type,
          size_bytes: a.size_bytes,
          created_at: a.created_at.toISOString(),
          source_phase: a.source_phase,
        })),
      },
      200
    );
  } catch (error) {
    console.error('Error fetching results:', error);
    return c.json(
      {
        error: {
          type: 'internal_server_error',
          code: 'RESULTS_FETCH_FAILED',
          message: 'Failed to fetch results',
          timestamp: new Date().toISOString(),
        },
      },
      500
    );
  }
});

// GET /:id/artifacts/:type - Get artifacts of specific type
runsRouter.get('/:id/artifacts/:type', async (c) => {
  try {
    const runId = c.req.param('id');
    const artifactType = c.req.param('type');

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

    const artifacts = await getArtifactsByType(runId, artifactType);

    return c.json(
      {
        type: artifactType,
        artifacts: artifacts.map((a) => ({
          id: a.id,
          storage_key: a.storage_key,
          content_type: a.content_type,
          size_bytes: a.size_bytes,
          created_at: a.created_at.toISOString(),
          source_phase: a.source_phase,
        })),
      },
      200
    );
  } catch (error) {
    console.error('Error fetching artifacts:', error);
    return c.json(
      {
        error: {
          type: 'internal_server_error',
          code: 'ARTIFACTS_FETCH_FAILED',
          message: 'Failed to fetch artifacts',
          timestamp: new Date().toISOString(),
        },
      },
      500
    );
  }
});

// POST /:id/artifacts - Register an artifact
runsRouter.post('/:id/artifacts', async (c) => {
  try {
    const runId = c.req.param('id');
    const body = await c.req.json();

    const artifactType = (body as any).artifact_type;
    const storageKey = (body as any).storage_key;
    const contentType = (body as any).content_type;
    const sizeBytes = (body as any).size_bytes;
    const sourcePhase = (body as any).source_phase;

    if (!artifactType || !storageKey || !contentType || !sizeBytes) {
      return c.json(
        {
          error: {
            type: 'validation_error',
            code: 'INVALID_ARTIFACT',
            message: 'Missing required artifact fields',
            timestamp: new Date().toISOString(),
          },
        },
        400
      );
    }

    const artifact = await registerArtifact(
      runId,
      artifactType,
      storageKey,
      contentType,
      sizeBytes,
      sourcePhase
    );

    return c.json(
      {
        id: artifact.id,
        run_id: artifact.run_id,
        artifact_type: artifact.artefact_type,
        storage_key: artifact.storage_key,
        content_type: artifact.content_type,
        size_bytes: artifact.size_bytes,
        created_at: artifact.created_at.toISOString(),
        source_phase: artifact.source_phase,
      },
      201
    );
  } catch (error) {
    console.error('Error registering artifact:', error);
    return c.json(
      {
        error: {
          type: 'internal_server_error',
          code: 'ARTIFACT_REGISTRATION_FAILED',
          message: 'Failed to register artifact',
          timestamp: new Date().toISOString(),
        },
      },
      500
    );
  }
});

export default runsRouter;
