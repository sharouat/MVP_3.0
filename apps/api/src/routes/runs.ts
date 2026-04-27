/**
 * Run Routes
 * GET / - List all recent runs
 * POST /create - Create a new run
 * GET /:projectId - List runs for a project
 * GET /detail/:id - Get run details
 * POST /:id/events - Log a run event
 * POST /:id/steps - Create a run step
 * PATCH /:id/steps/:stepId - Update run step status
 */

import { Hono } from 'hono';
import { validateRunParameters } from '../domain/parameter-validation';
import { createRun, getRun, listRuns, listAllRuns, updateRunStatus, cancelRun, deleteRun } from '../services/run-service';
import { enqueueRun } from '../services/queue-service';
import { db } from '../db/client';
import { createRunStep, updateStepStatus, logRunEvent } from '../services/run-step-service';
import { getArtifacts, getArtifactsByType, registerArtifact, storeMetrics } from '../services/results-service';
import { requireAuth, requireAuthOrWorker, requireWorkerAuth } from '../middleware/auth';
import { assertRunAccess, AccessDeniedError } from '../services/authz-service';
import type { User } from '../services/auth-service';
import { getStorageBackend } from '../services/storage-service';
import { readCsvHeaderFromStorage } from '../services/dataset-schema-service';
import { RunStatus } from '@aramis/shared';
import {
  buildAccuracyViewDto,
  buildChampionViewDto,
  buildPerformanceViewDto,
} from '../services/view-dto-service';
import {
  estimateRunDuration,
  computeRemainingMs,
  recordRunHistory,
  ARAMIS_PHASES,
  PHASE_PROPORTIONS,
  RunEstimate,
} from '../services/eta-service';
import { broadcastRunUpdate } from './updates';

function notFoundResponse() {
  return {
    error: {
      type: 'not_found',
      code: 'NOT_FOUND',
      message: 'Not found',
      timestamp: new Date().toISOString(),
    },
  } as const;
}

// In-memory cache of run estimates keyed by run_id.
// Cleared when a run completes or fails. Falls back to DB on cache miss (e.g. after restart).
const runEstimates = new Map<string, RunEstimate>();
const storage = getStorageBackend();

const runsRouter = new Hono<{ Variables: { user: User } }>();

// GET / - List all recent runs
runsRouter.get('/', requireAuth, async (c) => {
  try {
    const limit = parseInt(c.req.query('limit') || '50', 10);
    const offset = parseInt(c.req.query('offset') || '0', 10);
    const { runs, total } = await listAllRuns(Math.min(limit, 100), Math.max(offset, 0));

    return c.json(
      {
        total,
        runs: runs.map((run) => ({
          id: run.id,
          projectId: run.projectId,
          status: run.status,
          trainDatasetId: run.trainDatasetId,
          trainDatasetName: run.trainDatasetName ?? null,
          testDatasetId: run.testDatasetId,
          targetColumn: run.targetColumn,
          taskType: run.taskType,
          metric: run.metric,
          cvStrategy: run.cvStrategy,
          modelFamilies: run.modelFamilies,
          best_score: run.best_score,
          createdAt: run.createdAt.toISOString(),
          updatedAt: run.updatedAt.toISOString(),
        })),
      },
      200
    );
  } catch (error) {
    console.error('Error listing all runs:', error);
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

// POST / - Create a new run
runsRouter.post('/', requireAuth, async (c) => {
  try {
    const body = await c.req.json();

    // Handle both camelCase and snake_case field names
    const rawTestId = (body as any).testDatasetId || (body as any).test_dataset_id;
    const normalizedBody = {
      projectId: (body as any).projectId,
      train_dataset_id: (body as any).trainDatasetId || (body as any).train_dataset_id,
      // Treat empty string as "no test dataset" (schema allows optional/nullable)
      test_dataset_id: rawTestId && rawTestId.length > 0 ? rawTestId : undefined,
      target_column: (body as any).targetColumn || (body as any).target_column,
      task_type: (body as any).taskType || (body as any).task_type,
      metric: (body as any).metric,
      cv_strategy: (body as any).cvStrategy || (body as any).cv_strategy,
      model_families: (body as any).modelFamilies || (body as any).model_families,
      seed: (body as any).seed,
      n_folds: (body as any).n_folds,
      enable_pseudo_labeling: (body as any).enable_pseudo_labeling,
      enable_ensemble: (body as any).enable_ensemble,
      time_budget_minutes: (body as any).time_budget_minutes,
    };

    // Validate required parameters
    const validation = validateRunParameters(normalizedBody);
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
    const trainDatasetId = (data as any).train_dataset_id as string;
    const testDatasetId = ((data as any).test_dataset_id ?? null) as string | null;
    const targetColumn = (data as any).target_column as string;

    // Collect expert params into configSnapshot (stored in config_snapshot_json)
    const configSnapshot: Record<string, unknown> = {};
    for (const key of ['seed', 'n_folds', 'enable_pseudo_labeling', 'enable_ensemble',
      'time_budget_minutes']) {
      if ((data as any)[key] !== undefined) {
        configSnapshot[key] = (data as any)[key];
      }
    }

    const datasetLookup = await db.query(
      `SELECT id, storage_key
       FROM datasets
       WHERE id = $1
       LIMIT 1`,
      [trainDatasetId]
    );

    if (datasetLookup.rows.length === 0) {
      return c.json(
        {
          error: {
            type: 'validation_error',
            code: 'VALIDATION_ERROR',
            message: 'Invalid run parameters',
            errors: [
              {
                field: 'train_dataset_id',
                message: 'Dataset not found',
              },
            ],
            timestamp: new Date().toISOString(),
          },
        },
        400
      );
    }

    const datasetColumns = await readCsvHeaderFromStorage(storage, datasetLookup.rows[0].storage_key);
    if (!datasetColumns.includes(targetColumn)) {
      return c.json(
        {
          error: {
            type: 'validation_error',
            code: 'VALIDATION_ERROR',
            message: 'Invalid run parameters',
            errors: [
              {
                field: 'target_column',
                message: 'Target column does not exist in the selected dataset',
              },
            ],
            timestamp: new Date().toISOString(),
          },
        },
        400
      );
    }

    if (testDatasetId) {
      const testDatasetLookup = await db.query(
        `SELECT id
         FROM datasets
         WHERE id = $1
         LIMIT 1`,
        [testDatasetId]
      );

      if (testDatasetLookup.rows.length === 0) {
        return c.json(
          {
            error: {
              type: 'validation_error',
              code: 'VALIDATION_ERROR',
              message: 'Invalid run parameters',
              errors: [
                {
                  field: 'test_dataset_id',
                  message: 'Dataset not found',
                },
              ],
              timestamp: new Date().toISOString(),
            },
          },
          400
        );
      }
    }

    // Resolve project slug → UUID (create default project if missing)
    const projectSlug = normalizedBody.projectId || 'default';
    const projectLookup = await db.query(
      `SELECT id FROM projects WHERE slug = $1 LIMIT 1`,
      [projectSlug]
    );
    let projectUuid: string;
    if (projectLookup.rows.length === 0) {
      const created = await db.query(
        `INSERT INTO projects (name, slug) VALUES ($1, $2) RETURNING id`,
        ['Default Project', projectSlug]
      );
      projectUuid = created.rows[0].id;
    } else {
      projectUuid = projectLookup.rows[0].id;
    }

    // Create the run
    const run = await createRun({
      projectId: projectUuid,
      trainDatasetId,
      testDatasetId,
      targetColumn,
      idColumn: (data as any).id_column,
      taskType: (data as any).task_type,
      metric: data.metric,
      cvStrategy: (data as any).cv_strategy,
      modelFamilies: (data as any).model_families,
      configSnapshot,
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
runsRouter.get('/:projectId', requireAuth, async (c) => {
  try {
    const projectId = c.req.param('projectId')!;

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
runsRouter.get('/detail/:id', requireAuthOrWorker, async (c) => {
  try {
    const runId = c.req.param('id')!;
    const user = c.get('user') as User | undefined;
    if (user) {
      try { await assertRunAccess(user.id, runId); }
      catch (e) { if (e instanceof AccessDeniedError) return c.json(notFoundResponse(), 404); throw e; }
    };

    const result = await db.query(`SELECT * FROM runs WHERE id = $1`, [runId]);
    if (result.rows.length === 0) {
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

    const row = result.rows[0];
    return c.json(
      {
        id: row.id,
        projectId: row.project_id,
        trainDatasetId: row.train_dataset_id,
        testDatasetId: row.test_dataset_id,
        targetColumn: row.target_column,
        idColumn: row.id_column,
        taskType: row.task_type,
        metric: row.metric,
        cvStrategy: row.cv_strategy,
        modelFamilies: Array.isArray(row.model_families) ? row.model_families : [],
        status: row.status,
        best_score: row.best_score,
        progress_percent: row.progress_percent,
        current_phase: row.current_phase,
        eta_total_seconds: row.eta_total_seconds ? Number(row.eta_total_seconds) : null,
        eta_remaining_seconds: row.eta_remaining_seconds ? Number(row.eta_remaining_seconds) : null,
        eta_confidence: row.eta_confidence,
        error_code: row.error_code,
        error_message: row.error_message,
        configSnapshot: row.config_snapshot_json ?? {},
        createdAt: new Date(row.created_at).toISOString(),
        updatedAt: new Date(row.updated_at).toISOString(),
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
runsRouter.post('/:id/events', requireWorkerAuth, async (c) => {
  try {
    const runId = c.req.param('id')!;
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
runsRouter.post('/:id/steps', requireWorkerAuth, async (c) => {
  try {
    const runId = c.req.param('id')!;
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
runsRouter.patch('/:id/steps/:stepId', requireWorkerAuth, async (c) => {
  try {
    const runId = c.req.param('id')!;
    const stepId = c.req.param('stepId')!;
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

// POST /:id/metrics - Store metrics after ARAMIS execution (worker-only)
runsRouter.post('/:id/metrics', requireWorkerAuth, async (c) => {
  try {
    const runId = c.req.param('id')!;
    const body = (await c.req.json()) as any;

    await storeMetrics(runId, {
      best_score: body.best_score ?? null,
      baseline_score: body.baseline_score ?? null,
      model_scores: body.model_scores ?? null,
      model_stds: body.model_stds ?? null,
      n_train: body.n_train ?? null,
      n_test: body.n_test ?? null,
      repro_seed: body.repro_seed ?? null,
      top_features: body.top_features ?? null,
      training_history: body.training_history ?? null,
      holdout_score: body.holdout_score ?? null,
      phase2_confirmed_count: body.phase2_confirmed_count ?? null,
      phase2_rejected_count: body.phase2_rejected_count ?? null,
      failed_candidates_count: body.failed_candidates_count ?? null,
      diagnostics: body.diagnostics ?? null,
      total_duration_ms: body.total_duration_ms ?? 0,
      phase_durations: body.phase_durations ?? {},
      feature_count: body.feature_count ?? null,
      model_count: body.model_count ?? null,
    });

    return c.json({ ok: true }, 200);
  } catch (error) {
    console.error('Error storing metrics:', error);
    return c.json({ error: 'Failed to store metrics' }, 500);
  }
});

// GET /:id/results - Get run results and metrics
runsRouter.get('/:id/results', requireAuth, async (c) => {
  try {
    const runId = c.req.param('id')!;
    const user = c.get('user') as User;
    try { await assertRunAccess(user.id, runId); }
    catch (e) { if (e instanceof AccessDeniedError) return c.json(notFoundResponse(), 404); throw e; }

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
        best_score: run.best_score ?? null,
        baseline_score: run.baseline_score ?? null,
        model_scores: run.model_scores ?? null,
        model_stds: run.model_stds ?? null,
        n_train: run.n_train ?? null,
        n_test: run.n_test ?? null,
        repro_seed: run.repro_seed ?? null,
        top_features: run.top_features ?? null,
        holdout_score: run.holdout_score ?? null,
        phase2_confirmed_count: run.phase2_confirmed_count ?? null,
        phase2_rejected_count: run.phase2_rejected_count ?? null,
        failed_candidates_count: run.failed_candidates_count ?? null,
        diagnostics: run.diagnostics ?? null,
        candidates_evaluated: run.candidatesEvaluated ?? null,
        created_at: run.createdAt.toISOString(),
        started_at: (run.startedAt ?? run.createdAt).toISOString(),
        completed_at: run.updatedAt.toISOString(),
        artifacts: artifacts.map((a) => ({
          id: a.id,
          type: a.artefact_type,
          storage_key: a.storage_key,
          content_type: a.content_type,
          size_bytes: a.size_bytes,
          created_at: a.created_at.toISOString(),
          source_phase: a.source_phase,
          download_url: new URL(`/runs/${runId}/artifacts/${a.id}/download`, c.req.url).toString(),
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

// GET /:id/view/accuracy - Dedicated accuracy DTO
runsRouter.get('/:id/view/accuracy', requireAuth, async (c) => {
  try {
    const runId = c.req.param('id')!;
    const user = c.get('user') as User;
    try { await assertRunAccess(user.id, runId); }
    catch (e) { if (e instanceof AccessDeniedError) return c.json(notFoundResponse(), 404); throw e; }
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

    return c.json(buildAccuracyViewDto(run), 200);
  } catch (error) {
    console.error('Error building accuracy view:', error);
    return c.json(
      {
        error: {
          type: 'internal_server_error',
          code: 'VIEW_FETCH_FAILED',
          message: 'Failed to build accuracy view',
          timestamp: new Date().toISOString(),
        },
      },
      500
    );
  }
});

// GET /:id/view/champion - Dedicated champion DTO
runsRouter.get('/:id/view/champion', requireAuth, async (c) => {
  try {
    const runId = c.req.param('id')!;
    const user = c.get('user') as User;
    try { await assertRunAccess(user.id, runId); }
    catch (e) { if (e instanceof AccessDeniedError) return c.json(notFoundResponse(), 404); throw e; }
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

    return c.json(buildChampionViewDto(run), 200);
  } catch (error) {
    console.error('Error building champion view:', error);
    return c.json(
      {
        error: {
          type: 'internal_server_error',
          code: 'VIEW_FETCH_FAILED',
          message: 'Failed to build champion view',
          timestamp: new Date().toISOString(),
        },
      },
      500
    );
  }
});

// GET /:id/view/performance - Dedicated performance DTO
runsRouter.get('/:id/view/performance', requireAuth, async (c) => {
  try {
    const runId = c.req.param('id')!;
    const user = c.get('user') as User;
    try { await assertRunAccess(user.id, runId); }
    catch (e) { if (e instanceof AccessDeniedError) return c.json(notFoundResponse(), 404); throw e; }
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

    return c.json(buildPerformanceViewDto(run), 200);
  } catch (error) {
    console.error('Error building performance view:', error);
    return c.json(
      {
        error: {
          type: 'internal_server_error',
          code: 'VIEW_FETCH_FAILED',
          message: 'Failed to build performance view',
          timestamp: new Date().toISOString(),
        },
      },
      500
    );
  }
});

// GET /:id/artifacts/:type - Get artifacts of specific type
runsRouter.get('/:id/artifacts/:type', requireAuth, async (c) => {
  try {
    const runId = c.req.param('id')!;
    const artifactType = c.req.param('type')!;
    const user = c.get('user') as User;
    try { await assertRunAccess(user.id, runId); }
    catch (e) { if (e instanceof AccessDeniedError) return c.json(notFoundResponse(), 404); throw e; }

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

// GET /:id/artifacts/:artifactId/download - Download artifact file
runsRouter.get('/:id/artifacts/:artifactId/download', requireAuth, async (c) => {
  try {
    const runId = c.req.param('id')!;
    const artifactId = c.req.param('artifactId')!;
    const user = c.get('user') as User;
    try { await assertRunAccess(user.id, runId); }
    catch (e) { if (e instanceof AccessDeniedError) return c.json(notFoundResponse(), 404); throw e; }

    const artifacts = await getArtifacts(runId);
    const artifact = artifacts.find((a) => a.id === artifactId);

    if (!artifact) {
      return c.json(
        {
          error: {
            type: 'not_found',
            code: 'ARTIFACT_NOT_FOUND',
            message: `Artifact not found: ${artifactId}`,
            timestamp: new Date().toISOString(),
          },
        },
        404
      );
    }

    const stream = await storage.getStream(artifact.storage_key);
    if (!stream) {
      return c.json(
        {
          error: {
            type: 'not_found',
            code: 'ARTIFACT_FILE_NOT_FOUND',
            message: 'Artifact file not available in storage',
            timestamp: new Date().toISOString(),
          },
        },
        404
      );
    }

    const filename = artifact.storage_key.split('/').pop() ?? artifactId;
    c.header('Content-Type', artifact.content_type || 'application/octet-stream');
    c.header('Content-Disposition', `attachment; filename="${filename}"`);
    c.header('Content-Length', String(artifact.size_bytes));

    // Stream the file to the response
    return new Response(stream as unknown as ReadableStream, {
      headers: {
        'Content-Type': artifact.content_type || 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': String(artifact.size_bytes),
      },
    });
  } catch (error) {
    console.error('Error downloading artifact:', error);
    return c.json(
      {
        error: {
          type: 'internal_server_error',
          code: 'ARTIFACT_DOWNLOAD_FAILED',
          message: 'Failed to download artifact',
          timestamp: new Date().toISOString(),
        },
      },
      500
    );
  }
});

// POST /:id/artifacts - Register an artifact
runsRouter.post('/:id/artifacts', requireWorkerAuth, async (c) => {
  try {
    const runId = c.req.param('id')!;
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

// POST /:id/estimate - Compute initial ETA for a run (called by worker at startup)
runsRouter.post('/:id/estimate', requireWorkerAuth, async (c) => {
  try {
    const runId = c.req.param('id')!;
    const body = await c.req.json();
    const { row_count, column_count, task_type, metric, model_families } = body;

    if (!row_count || !column_count || !task_type) {
      return c.json({ error: 'Missing required fields: row_count, column_count, task_type' }, 400);
    }

    const estimate = await estimateRunDuration({
      row_count,
      column_count,
      task_type,
      metric: metric || '',
      model_families: model_families || [],
    });

    // Cache in memory + persist the high-level numbers in runs
    runEstimates.set(runId, estimate);

    await db.query(
      `UPDATE runs
       SET eta_total_seconds = $1,
           eta_remaining_seconds = $1,
           eta_confidence = $2,
           updated_at = NOW()
       WHERE id = $3`,
      [Math.round(estimate.total_ms / 1000), estimate.confidence, runId]
    );

    const totalSeconds = Math.round(estimate.total_ms / 1000);
    broadcastRunUpdate(runId, {
      type: 'estimate',
      run: {
        id: runId,
        eta_total_seconds: totalSeconds,
        eta_remaining_seconds: totalSeconds,
        eta_confidence: estimate.confidence,
      },
    });

    return c.json(estimate, 200);
  } catch (error) {
    console.error('Error estimating run:', error);
    return c.json({ error: 'Failed to estimate run' }, 500);
  }
});

// PATCH /:id/progress - Update run progress with phase-level tracking
// Body can contain:
//   - phase_started: string → inserts/updates run_steps row to 'running'
//   - phase_completed: string → updates run_steps row to 'completed' + duration_ms
//   - progress_percent, current_phase → direct updates to runs table
runsRouter.patch('/:id/progress', requireWorkerAuth, async (c) => {
  try {
    const runId = c.req.param('id')!;
    const body = await c.req.json();
    const { phase_started, phase_completed, progress_percent, current_phase, candidates_evaluated } = body;

    // Handle phase start: create/update run_steps row
    if (phase_started) {
      await db.query(
        `INSERT INTO run_steps (run_id, phase_code, status, started_at)
         VALUES ($1, $2, 'running', NOW())
         ON CONFLICT (run_id, phase_code) DO NOTHING`,
        [runId, phase_started]
      );
    }

    // Handle phase completion: set finished_at and duration_ms
    if (phase_completed) {
      await db.query(
        `UPDATE run_steps
         SET status = 'completed',
             finished_at = NOW(),
             duration_ms = EXTRACT(EPOCH FROM (NOW() - started_at)) * 1000
         WHERE run_id = $1 AND phase_code = $2 AND status = 'running'`,
        [runId, phase_completed]
      );
    }

    // Compute fresh progress + ETA from run_steps state
    const stepsResult = await db.query(
      `SELECT phase_code, status, duration_ms, started_at
       FROM run_steps
       WHERE run_id = $1`,
      [runId]
    );

    const completedPhases: string[] = [];
    const phaseDurations: Record<string, number> = {};
    let runningPhase: string | null = null;
    let runningPhaseStartMs = 0;

    for (const row of stepsResult.rows) {
      if (row.status === 'completed') {
        completedPhases.push(row.phase_code);
        phaseDurations[row.phase_code] = Number(row.duration_ms || 0);
      } else if (row.status === 'running') {
        runningPhase = row.phase_code;
        runningPhaseStartMs = new Date(row.started_at).getTime();
      }
    }

    const activePhase = current_phase || runningPhase;
    const currentPhaseElapsedMs = runningPhaseStartMs > 0 ? Date.now() - runningPhaseStartMs : 0;

    // Compute progress from completed phases count
    const computedProgress =
      progress_percent !== undefined
        ? progress_percent
        : Math.round((completedPhases.length / ARAMIS_PHASES.length) * 100);

    // Compute remaining time — use cached estimate or rebuild from DB on cache miss
    let etaRemainingSeconds: number | null = null;
    let estimate = runEstimates.get(runId);
    if (!estimate) {
      // DB fallback: reconstruct from persisted eta_total_seconds after a server restart
      const etaRow = await db.query(
        `SELECT eta_total_seconds, eta_confidence FROM runs WHERE id = $1`,
        [runId]
      );
      if (etaRow.rows.length > 0 && etaRow.rows[0].eta_total_seconds) {
        const totalMs = Number(etaRow.rows[0].eta_total_seconds) * 1000;
        estimate = {
          total_ms: totalMs,
          confidence: etaRow.rows[0].eta_confidence ?? 'low',
          phase_estimates: ARAMIS_PHASES.map((phase) => ({
            phase,
            estimated_ms: totalMs * (PHASE_PROPORTIONS[phase] ?? 0),
          })),
          sample_size: 0,
        };
        runEstimates.set(runId, estimate);
      }
    }
    if (estimate) {
      const remainingMs = computeRemainingMs(
        estimate,
        completedPhases,
        activePhase,
        currentPhaseElapsedMs
      );
      etaRemainingSeconds = Math.round(remainingMs / 1000);
    }

    // Persist on runs row.
    // started_at is set once on the first progress update (COALESCE keeps the original value).
    // candidates_evaluated is set via COALESCE so it can only increase (never reset to null).
    const updateSql = `
      UPDATE runs
      SET progress_percent = $1,
          current_phase = $2,
          eta_remaining_seconds = COALESCE($3, eta_remaining_seconds),
          started_at = COALESCE(started_at, NOW()),
          candidates_evaluated = COALESCE($5, candidates_evaluated),
          updated_at = NOW()
      WHERE id = $4
      RETURNING *
    `;
    const result = await db.query(updateSql, [
      Math.min(100, Math.max(0, computedProgress)),
      activePhase,
      etaRemainingSeconds,
      runId,
      candidates_evaluated != null ? Number(candidates_evaluated) : null,
    ]);

    if (result.rows.length === 0) {
      return c.json({ error: 'Run not found' }, 404);
    }

    const run = result.rows[0];

    // Broadcast progress update to SSE subscribers so the frontend sees live updates
    broadcastRunUpdate(runId, {
      type: 'progress',
      run: {
        id: run.id,
        status: run.status,
        progress_percent: run.progress_percent,
        current_phase: run.current_phase,
        eta_remaining_seconds: run.eta_remaining_seconds,
        eta_total_seconds: run.eta_total_seconds,
        eta_confidence: run.eta_confidence,
      },
    });

    return c.json(
      {
        id: run.id,
        progress_percent: run.progress_percent,
        current_phase: run.current_phase,
        eta_remaining_seconds: run.eta_remaining_seconds,
        eta_total_seconds: run.eta_total_seconds,
        eta_confidence: run.eta_confidence,
        status: run.status,
        phase_durations: phaseDurations,
        completed_phases: completedPhases,
      },
      200
    );
  } catch (error) {
    console.error('Error updating run progress:', error);
    return c.json({ error: 'Failed to update progress' }, 500);
  }
});

// POST /:id/history - Record run completion in eta_history for future calibration
runsRouter.post('/:id/history', requireWorkerAuth, async (c) => {
  try {
    const runId = c.req.param('id')!;
    const body = await c.req.json();
    const { row_count, column_count, task_type, metric, model_families, actual_total_duration_ms, phase_durations } = body;

    await recordRunHistory(
      runId,
      { row_count, column_count, task_type, metric, model_families },
      actual_total_duration_ms,
      phase_durations || {}
    );

    // Clear in-memory cache
    runEstimates.delete(runId);

    return c.json({ ok: true }, 200);
  } catch (error) {
    console.error('Error recording run history:', error);
    return c.json({ error: 'Failed to record history' }, 500);
  }
});

// GET /:id/phases - Get the run_steps breakdown for a run
runsRouter.get('/:id/phases', requireAuth, async (c) => {
  try {
    const runId = c.req.param('id')!;
    const result = await db.query(
      `SELECT phase_code, status, started_at, finished_at, duration_ms
       FROM run_steps
       WHERE run_id = $1
       ORDER BY started_at ASC NULLS LAST, phase_code ASC`,
      [runId]
    );

    // Build full phase list, merging DB state with the canonical ordering
    const dbMap = new Map<string, any>();
    for (const row of result.rows) {
      dbMap.set(row.phase_code, row);
    }

    const estimate = runEstimates.get(runId);

    const phases = ARAMIS_PHASES.map((phase) => {
      const dbRow = dbMap.get(phase);
      const est = estimate?.phase_estimates.find((p) => p.phase === phase);
      return {
        phase_code: phase,
        status: dbRow?.status || 'pending',
        started_at: dbRow?.started_at || null,
        finished_at: dbRow?.finished_at || null,
        duration_ms: dbRow?.duration_ms ? Number(dbRow.duration_ms) : null,
        estimated_ms: est?.estimated_ms || null,
      };
    });

    return c.json({ phases }, 200);
  } catch (error) {
    console.error('Error fetching phases:', error);
    return c.json({ error: 'Failed to fetch phases' }, 500);
  }
});

// PATCH /:id/cancel - Cancel a run
runsRouter.patch('/:id/cancel', requireAuth, async (c) => {
  try {
    const runId = c.req.param('id')!;

    const updatedRun = await cancelRun(runId);

    broadcastRunUpdate(runId, {
      type: 'status',
      run: { id: runId, status: 'CANCELLED' },
    });

    return c.json(
      {
        id: updatedRun.id,
        projectId: updatedRun.projectId,
        trainDatasetId: updatedRun.trainDatasetId,
        testDatasetId: updatedRun.testDatasetId,
        targetColumn: updatedRun.targetColumn,
        taskType: updatedRun.taskType,
        metric: updatedRun.metric,
        cvStrategy: updatedRun.cvStrategy,
        modelFamilies: updatedRun.modelFamilies,
        status: updatedRun.status,
        createdAt: updatedRun.createdAt.toISOString(),
        updatedAt: updatedRun.updatedAt.toISOString(),
      },
      200
    );
  } catch (error) {
    console.error('Error cancelling run:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';

    // Check if it's a state transition error (409 Conflict)
    if (errorMessage.includes('Cannot cancel run')) {
      return c.json(
        {
          error: {
            type: 'conflict',
            code: 'INVALID_STATE_TRANSITION',
            message: errorMessage,
            timestamp: new Date().toISOString(),
          },
        },
        409
      );
    }

    if (errorMessage.includes('not found')) {
      return c.json(
        {
          error: {
            type: 'not_found',
            code: 'RUN_NOT_FOUND',
            message: errorMessage,
            timestamp: new Date().toISOString(),
          },
        },
        404
      );
    }

    return c.json(
      {
        error: {
          type: 'internal_server_error',
          code: 'CANCEL_FAILED',
          message: 'Failed to cancel run',
          timestamp: new Date().toISOString(),
        },
      },
      500
    );
  }
});

// DELETE /:id - Delete a run
runsRouter.delete('/:id', requireAuth, async (c) => {
  try {
    const runId = c.req.param('id')!;
    const user = c.get('user') as User;
    try { await assertRunAccess(user.id, runId); }
    catch (e) { if (e instanceof AccessDeniedError) return c.json(notFoundResponse(), 404); throw e; }

    await deleteRun(runId);

    return c.body(null, 204);
  } catch (error) {
    console.error('Error deleting run:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';

    if (errorMessage.includes('Cannot delete run')) {
      return c.json(
        {
          error: {
            type: 'conflict',
            code: 'INVALID_STATE_TRANSITION',
            message: errorMessage,
            timestamp: new Date().toISOString(),
          },
        },
        409
      );
    }

    if (errorMessage.includes('Run not found')) {
      return c.json(
        {
          error: {
            type: 'not_found',
            code: 'RUN_NOT_FOUND',
            message: errorMessage,
            timestamp: new Date().toISOString(),
          },
        },
        404
      );
    }

    return c.json(
      {
        error: {
          type: 'internal_server_error',
          code: 'DELETE_FAILED',
          message: 'Failed to delete run',
          timestamp: new Date().toISOString(),
        },
      },
      500
    );
  }
});

// GET /:id/preprocessing_summary — sprint 3
runsRouter.get('/:id/preprocessing_summary', requireAuth, async (c) => {
  try {
    const runId = c.req.param('id')!;
    const user = c.get('user') as User;
    await assertRunAccess(user.id, runId);

    const result = await db.query<{
      preprocessing_summary: { missing_values: Record<string, number>; encoded_columns: string[]; scaling_params: Record<string, unknown> } | null;
    }>(
      `SELECT preprocessing_summary
       FROM runs
       WHERE id = $1`,
      [runId]
    );

    const row = result.rows[0];
    const summary = row?.preprocessing_summary ?? null;

    return c.json({
      run_id: runId,
      missing_values: summary?.missing_values ?? {},
      encoded_columns: summary?.encoded_columns ?? [],
      scaling_params: summary?.scaling_params ?? {},
    });
  } catch (e) {
    if (e instanceof AccessDeniedError) return c.json(notFoundResponse(), 404);
    throw e;
  }
});

// GET /:id/training_history — sprint 3
runsRouter.get('/:id/training_history', requireAuth, async (c) => {
  try {
    const runId = c.req.param('id')!;
    const user = c.get('user') as User;
    await assertRunAccess(user.id, runId);

    const result = await db.query<{
      training_history: Array<{ iteration: number; score: number; std: number; phase: string }> | null;
    }>(
      `SELECT training_history
       FROM runs
       WHERE id = $1`,
      [runId]
    );

    const row = result.rows[0];
    const training_history: Array<unknown> = row?.training_history ?? [];

    return c.json({ run_id: runId, training_history });
  } catch (e) {
    if (e instanceof AccessDeniedError) return c.json(notFoundResponse(), 404);
    throw e;
  }
});

// GET /:id/models/:modelKey/curves — sprint 3
runsRouter.get('/:id/models/:modelKey/curves', requireAuth, async (c) => {
  try {
    const runId = c.req.param('id')!;
    const modelKey = c.req.param('modelKey')!;
    const user = c.get('user') as User;
    await assertRunAccess(user.id, runId);

    const result = await db.query<{
      model_curves: Record<string, { roc_curve: { fpr: number[]; tpr: number[] }; pr_curve: { precision: number[]; recall: number[] } }> | null;
    }>(
      `SELECT model_curves
       FROM runs
       WHERE id = $1`,
      [runId]
    );

    const row = result.rows[0];
    const curves = row?.model_curves?.[modelKey] ?? null;

    return c.json({
      run_id: runId,
      model_key: modelKey,
      roc_curve: curves?.roc_curve ?? null,
      pr_curve: curves?.pr_curve ?? null,
    });
  } catch (e) {
    if (e instanceof AccessDeniedError) return c.json(notFoundResponse(), 404);
    throw e;
  }
});

export default runsRouter;
