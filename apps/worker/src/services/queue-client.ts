/**
 * Queue Client
 * HTTP client for communicating with API queue
 */

export interface QueuedJob {
  id: string;
  run_id: string;
  status: 'pending' | 'started' | 'completed' | 'failed';
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
  error_code: string | null;
  error_message: string | null;
}

const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:3001';
const WORKER_API_TOKEN = process.env.WORKER_API_TOKEN || 'aramis-worker-dev-token';

function workerHeaders(): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'x-aramis-worker-token': WORKER_API_TOKEN,
  };
}

/**
 * Get next queued job from API
 */
export async function getQueuedJob(): Promise<QueuedJob | null> {
  try {
    const response = await fetch(`${API_BASE_URL}/queue/next`, {
      method: 'GET',
      headers: workerHeaders(),
    });

    if (response.status === 204) {
      // No jobs available
      return null;
    }

    if (!response.ok) {
      throw new Error(`API error: ${response.status} ${response.statusText}`);
    }

    return response.json();
  } catch (error) {
    console.error('Error fetching queued job:', error);
    throw error;
  }
}

/**
 * Mark job as started
 */
export async function markJobStarted(jobId: string): Promise<QueuedJob> {
  try {
    const response = await fetch(`${API_BASE_URL}/queue/${jobId}/started`, {
      method: 'PATCH',
      headers: workerHeaders(),
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status} ${response.statusText}`);
    }

    return response.json();
  } catch (error) {
    console.error('Error marking job as started:', error);
    throw error;
  }
}

/**
 * Mark job as completed
 */
export async function markJobCompleted(jobId: string): Promise<QueuedJob> {
  try {
    const response = await fetch(`${API_BASE_URL}/queue/${jobId}/completed`, {
      method: 'PATCH',
      headers: workerHeaders(),
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status} ${response.statusText}`);
    }

    return response.json();
  } catch (error) {
    console.error('Error marking job as completed:', error);
    throw error;
  }
}

/**
 * Mark job as failed with error details
 */
export async function markJobFailed(
  jobId: string,
  errorCode: string,
  errorMessage: string
): Promise<QueuedJob> {
  try {
    const response = await fetch(`${API_BASE_URL}/queue/${jobId}/failed`, {
      method: 'PATCH',
      headers: workerHeaders(),
      body: JSON.stringify({
        error_code: errorCode,
        error_message: errorMessage,
      }),
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status} ${response.statusText}`);
    }

    return response.json();
  } catch (error) {
    console.error('Error marking job as failed:', error);
    throw error;
  }
}
