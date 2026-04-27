import { timingSafeEqual } from 'crypto';
import { Context, Next } from 'hono';
import { getCookie } from 'hono/cookie';
import { getApiEnv } from '@aramis/config';
import { getSessionUser, User } from '../services/auth-service';

declare global {
  namespace HonoRequest {
    interface HonoRequest {
      user?: User;
    }
  }
}

export async function requireAuth(c: Context, next: Next) {
  const token = getCookie(c, 'session');

  if (!token) {
    return c.json(
      {
        error: {
          type: 'unauthorized',
          code: 'NO_SESSION',
          message: 'No session token provided',
          timestamp: new Date().toISOString(),
        },
      },
      401
    );
  }

  try {
    const user = await getSessionUser(token);

    if (!user) {
      return c.json(
        {
          error: {
            type: 'unauthorized',
            code: 'INVALID_SESSION',
            message: 'Session expired or invalid',
            timestamp: new Date().toISOString(),
          },
        },
        401
      );
    }

    c.set('user', user);
    return await next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return c.json(
      {
        error: {
          type: 'internal_server_error',
          code: 'AUTH_ERROR',
          message: 'Authentication error',
          timestamp: new Date().toISOString(),
        },
      },
      500
    );
  }
}

function hasValidWorkerToken(c: Context): boolean {
  const token = c.req.header('x-aramis-worker-token');
  if (!token) return false;

  const expected = getApiEnv().WORKER_API_TOKEN;

  const tokenBuf = Buffer.from(token);
  const expectedBuf = Buffer.from(expected);

  // timingSafeEqual requires equal-length buffers — reject immediately on mismatch
  if (tokenBuf.length !== expectedBuf.length) return false;

  return timingSafeEqual(tokenBuf, expectedBuf);
}

export async function requireWorkerAuth(c: Context, next: Next) {
  if (!hasValidWorkerToken(c)) {
    return c.json(
      {
        error: {
          type: 'unauthorized',
          code: 'INVALID_WORKER_TOKEN',
          message: 'Missing or invalid worker token',
          timestamp: new Date().toISOString(),
        },
      },
      401
    );
  }

  return await next();
}

export async function requireAuthOrWorker(c: Context, next: Next) {
  if (hasValidWorkerToken(c)) {
    return await next();
  }

  return requireAuth(c, next);
}
