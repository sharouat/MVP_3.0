/**
 * API Client
 * HTTP client for communicating with ARAMIS API
 */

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
      headers: {
        'Content-Type': 'application/json',
      },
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
    headers: {
      'Content-Type': 'application/json',
    },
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
    headers: {
      'Content-Type': 'application/json',
    },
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
    headers: {
      'Content-Type': 'application/json',
    },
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
