/**
 * ARAMIS API - HTTP Server
 * Responsibilities: Auth, Run management, ETA estimation, Artefact access
 * Using Hono framework with Node.js adapter
 */

import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { getApiEnv } from '@aramis/config';
import { initDatabase } from './db/client';
import { runMigrations } from './db/migrations';
import authRouter from './routes/auth';
import runsRouter from './routes/runs';
import queueRouter from './routes/queue';

const app = new Hono();
const env = getApiEnv();

// Health check endpoint
app.get('/health', (c) => {
  return c.json({
    status: 'ok',
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

// Mount routers
app.route('/auth', authRouter);
app.route('/runs', runsRouter);
app.route('/queue', queueRouter);

// Export app for testing
export default app;

// Start server
async function startServer() {
  const port = env.PORT;
  console.log(`Starting API server on port ${port}...`);

  try {
    // Initialize database and run migrations
    await initDatabase();
    await runMigrations();

    serve(
      {
        fetch: app.fetch,
        port,
      },
      (info) => {
        console.log(`✓ API server running on http://localhost:${info.port}`);
      }
    );
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
