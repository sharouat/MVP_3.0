/**
 * Real-Time Updates Routes
 * Server-Sent Events for run status and metrics updates
 */

import { Hono } from 'hono';
import { getRun } from '../services/run-service';
import { getArtifacts } from '../services/results-service';
import { SseConnectionRegistry } from './sse-connection-registry';
import { requireAuth } from '../middleware/auth';

const updatesRouter = new Hono();
const connectionRegistry = new SseConnectionRegistry();

/**
 * Broadcast run update to all connected clients
 */
export function broadcastRunUpdate(runId: string, data: any) {
  const message = `data: ${JSON.stringify(data)}\n\n`;
  connectionRegistry.broadcast(runId, new TextEncoder().encode(message));
}

/**
 * GET /runs/:id/updates - Subscribe to run updates via SSE
 */
updatesRouter.get('/runs/:id/updates', requireAuth, async (c) => {
  const runId = c.req.param('id')!;

  try {
    // Verify run exists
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

    // Set up SSE response
    let connectionId: string | null = null;

    const stream = new ReadableStream({
      async start(controller) {
        const heartbeatInterval = setInterval(() => {
          try {
            controller.enqueue(new TextEncoder().encode(': heartbeat\n\n'));
          } catch {
            if (connectionId) {
              connectionRegistry.remove(runId, connectionId);
            }
          }
        }, 30000);

        connectionId = connectionRegistry.add(runId, {
          controller,
          heartbeatInterval,
        });

        // Send initial run data
        const initialData = {
          type: 'initial',
          run: {
            id: run.id,
            status: run.status,
            best_score: run.best_score,
            createdAt: run.createdAt.toISOString(),
            updatedAt: run.updatedAt.toISOString(),
          },
        };

        controller.enqueue(
          new TextEncoder().encode(`data: ${JSON.stringify(initialData)}\n\n`)
        );
      },

      cancel() {
        if (connectionId) {
          connectionRegistry.remove(runId, connectionId);
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*',
      },
    });
  } catch (error) {
    console.error('Error setting up SSE:', error);
    return c.json(
      {
        error: {
          type: 'internal_server_error',
          code: 'SSE_SETUP_FAILED',
          message: 'Failed to establish real-time connection',
          timestamp: new Date().toISOString(),
        },
      },
      500
    );
  }
});

export default updatesRouter;
