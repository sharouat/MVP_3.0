import { Hono } from 'hono';
import { requireAuth } from '../middleware/auth';
import { db } from '../db/client';

const monitoringRouter = new Hono();

monitoringRouter.get('/health', requireAuth, (c) => {
  const mem = process.memoryUsage();
  const uptime = process.uptime();

  return c.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime_seconds: Math.floor(uptime),
    memory: {
      heapUsed: mem.heapUsed,
      heapTotal: mem.heapTotal,
      rss: mem.rss,
      external: mem.external,
    },
  });
});

monitoringRouter.get('/queue', requireAuth, async (c) => {
  const result = await db.query<{ status: string; count: string }>(
    `SELECT status, COUNT(*) AS count
     FROM runs
     GROUP BY status
     ORDER BY status`
  );

  const counts: Record<string, number> = {};
  for (const row of result.rows) {
    counts[row.status] = parseInt(row.count, 10);
  }

  return c.json({
    timestamp: new Date().toISOString(),
    run_counts: counts,
    queued: counts['QUEUED'] ?? 0,
    running: counts['RUNNING'] ?? 0,
  });
});

monitoringRouter.get('/alerts', requireAuth, async (c) => {
  const result = await db.query<{ id: string; error_code: string; error_message: string; updated_at: Date }>(
    `SELECT id, error_code, error_message, updated_at
     FROM runs
     WHERE status = 'FAILED'
       AND updated_at > NOW() - INTERVAL '24 hours'
     ORDER BY updated_at DESC
     LIMIT 20`
  );

  return c.json({
    timestamp: new Date().toISOString(),
    alerts: result.rows.map((row) => ({
      run_id: row.id,
      error_code: row.error_code,
      error_message: row.error_message,
      failed_at: row.updated_at,
    })),
  });
});

export default monitoringRouter;
