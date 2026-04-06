/**
 * ARAMIS API - HTTP Server
 * Responsibilities: Auth, Run management, ETA estimation, Artefact access
 * Using Hono framework with Node.js adapter
 */

import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { getApiEnv } from '@aramis/config';
import authRouter from './routes/auth';
import runsRouter from './routes/runs';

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

// Export app for testing
export default app;

// Start server
const port = env.PORT;
console.log(`Starting API server on port ${port}...`);

serve(
  {
    fetch: app.fetch,
    port,
  },
  (info) => {
    console.log(`API server running on http://localhost:${info.port}`);
  }
);
