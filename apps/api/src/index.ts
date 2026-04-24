/**
 * ARAMIS API - HTTP Server
 * Responsibilities: Auth, Run management, ETA estimation, Artefact access
 * Using Hono framework with Node.js adapter
 */

import 'dotenv/config.js';
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { getApiEnv } from '@aramis/config';
import { initDatabase } from './db/client';
import { runMigrations } from './db/migrations';
import { seedDemoUsers, seedTestDatasets } from './services/auth-service';
import authRouter from './routes/auth';
import runsRouter from './routes/runs';
import queueRouter from './routes/queue';
import datasetsRouter from './routes/datasets';
import updatesRouter from './routes/updates';

const app = new Hono();
const env = getApiEnv();

// CORS middleware
app.use('*', cors({
  origin: ['http://localhost:3000', 'http://localhost:3002'],
  credentials: true,
  allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'PUT', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization', 'Cookie'],
  exposeHeaders: ['Set-Cookie'],
  maxAge: 86400,
}));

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
app.route('/datasets', datasetsRouter);
app.route('/', updatesRouter);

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

    // Seed demo users for initial setup
    await seedDemoUsers();

    // Seed test datasets for initial setup
    await seedTestDatasets();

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
