/**
 * API Client
 * HTTP client for communicating with ARAMIS API
 */

import { getWorkerEnv } from '@aramis/config';

function workerJsonHeaders(): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'x-aramis-worker-token': getWorkerEnv().WORKER_API_TOKEN,
  };
}

/**
 * Log a run event to the API
 */
export async function logRunEvent(
  apiBaseUrl: string,
  runId: string,
  eventType: string,
  message: string
): Promise<void> {
  try {
    const response = await fetch(`${apiBaseUrl}/runs/${runId}/events`, {
      method: 'POST',
      headers: workerJsonHeaders(),
      body: JSON.stringify({
        event_type: eventType,
        message,
      }),
    });

    if (!response.ok) {
      console.error(
        `Failed to log event: ${response.status} ${response.statusText}`,
        await response.text()
      );
    }
  } catch (error) {
    console.error('Error logging run event:', error);
    // Don't throw - event logging failures shouldn't block execution
  }
}

/**
 * Create a run step
 */
export async function createRunStep(
  apiBaseUrl: string,
  runId: string,
  phaseCode: string
): Promise<string> {
  const response = await fetch(`${apiBaseUrl}/runs/${runId}/steps`, {
    method: 'POST',
    headers: workerJsonHeaders(),
    body: JSON.stringify({
      phase_code: phaseCode,
    }),
  });

  if (!response.ok) {
    throw new Error(`Failed to create run step: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  return data.id;
}

/**
 * Update a run step status
 */
export async function updateRunStep(
  apiBaseUrl: string,
  runId: string,
  stepId: string,
  status: 'running' | 'completed' | 'failed' | 'skipped'
): Promise<void> {
  const response = await fetch(`${apiBaseUrl}/runs/${runId}/steps/${stepId}`, {
    method: 'PATCH',
    headers: workerJsonHeaders(),
    body: JSON.stringify({
      status,
    }),
  });

  if (!response.ok) {
    throw new Error(`Failed to update run step: ${response.status} ${response.statusText}`);
  }
}

/**
 * Register an artifact for a run
 */
export async function registerArtifact(
  apiBaseUrl: string,
  runId: string,
  artifactType: string,
  storageKey: string,
  contentType: string,
  sizeBytes: number,
  sourcePhase?: string
): Promise<void> {
  const response = await fetch(`${apiBaseUrl}/runs/${runId}/artifacts`, {
    method: 'POST',
    headers: workerJsonHeaders(),
    body: JSON.stringify({
      artifact_type: artifactType,
      storage_key: storageKey,
      content_type: contentType,
      size_bytes: sizeBytes,
      source_phase: sourcePhase,
    }),
  });

  if (!response.ok) {
    console.error(`Failed to register artifact: ${response.status} ${response.statusText}`);
    // Don't throw - artifact registration failures shouldn't block execution
  }
}

/**
 * Update run progress (phase-level tracking)
 */
export async function updateRunProgress(
  apiBaseUrl: string,
  runId: string,
  updates: {
    phase_started?: string;
    phase_completed?: string;
    progress_percent?: number;
    current_phase?: string;
  }
): Promise<void> {
  try {
    const response = await fetch(`${apiBaseUrl}/runs/${runId}/progress`, {
      method: 'PATCH',
      headers: workerJsonHeaders(),
      body: JSON.stringify(updates),
    });

    if (!response.ok) {
      console.error(`Failed to update progress: ${response.status} ${response.statusText}`);
    }
  } catch (error) {
    console.error('Error updating run progress:', error);
  }
}

/**
 * Request initial ETA estimate from the API
 */
export async function estimateRun(
  apiBaseUrl: string,
  runId: string,
  metadata: {
    row_count: number;
    column_count: number;
    task_type: string;
    metric: string;
    model_families: string[];
  }
): Promise<void> {
  try {
    const response = await fetch(`${apiBaseUrl}/runs/${runId}/estimate`, {
      method: 'POST',
      headers: workerJsonHeaders(),
      body: JSON.stringify(metadata),
    });

    if (!response.ok) {
      console.error(`Failed to estimate run: ${response.status} ${response.statusText}`);
    }
  } catch (error) {
    console.error('Error estimating run:', error);
  }
}

/**
 * Submit final metrics to the API after ARAMIS execution
 */
export async function submitMetrics(
  apiBaseUrl: string,
  runId: string,
  metrics: {
    best_score: number | null;
    baseline_score: number | null;
    model_scores?: Record<string, number> | null;
    model_stds?: Record<string, number> | null;
    n_train?: number | null;
    n_test?: number | null;
    repro_seed?: number | null;
    top_features?: Array<{
      rank: number;
      name: string;
      scenario: string;
      delta_cv: number;
      model: string;
    }> | null;
    training_history?: Array<{
      iteration: number;
      score: number;
      std: number;
      phase: string;
    }> | null;
    holdout_score?: number | null;
    phase2_confirmed_count?: number | null;
    phase2_rejected_count?: number | null;
    failed_candidates_count?: number | null;
    diagnostics?: {
      excluded_count: number;
      failures_by_reason: Record<string, number>;
      exclusions_by_reason: Record<string, number>;
    } | null;
    total_duration_ms: number;
    phase_durations: Record<string, number>;
  }
): Promise<void> {
  try {
    const response = await fetch(`${apiBaseUrl}/runs/${runId}/metrics`, {
      method: 'POST',
      headers: workerJsonHeaders(),
      body: JSON.stringify(metrics),
    });

    if (!response.ok) {
      console.error(`Failed to submit metrics: ${response.status} ${response.statusText}`);
    }
  } catch (error) {
    console.error('Error submitting metrics:', error);
  }
}

/**
 * Record completed run in eta_history for future calibration
 */
export async function recordRunHistory(
  apiBaseUrl: string,
  runId: string,
  data: {
    row_count: number;
    column_count: number;
    task_type: string;
    metric: string;
    model_families: string[];
    actual_total_duration_ms: number;
    phase_durations: Record<string, number>;
  }
): Promise<void> {
  try {
    const response = await fetch(`${apiBaseUrl}/runs/${runId}/history`, {
      method: 'POST',
      headers: workerJsonHeaders(),
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      console.error(`Failed to record history: ${response.status} ${response.statusText}`);
    }
  } catch (error) {
    console.error('Error recording run history:', error);
  }
}
