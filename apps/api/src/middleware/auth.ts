/**
 * Authentication Middleware
 * Hono middleware for protecting routes
 */

import { Context, Next } from 'hono';
import { getCookie } from 'hono/cookie';
import { getSessionUser, User } from '../services/auth-service';

declare global {
  namespace HonoRequest {
    interface HonoRequest {
      user?: User;
    }
  }
}

/**
 * Middleware to require authentication
 * Verifies session token and attaches user to context
 */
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

    // Store user in context for use in route handlers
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
  const expected = process.env.WORKER_API_TOKEN || 'aramis-worker-dev-token';
  return Boolean(token) && token === expected;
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
    await next();
    return;
  }

  return requireAuth(c, next);
}
