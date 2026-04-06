/**
 * Authentication Routes
 * POST /auth/login
 * POST /auth/logout
 */

import { Hono } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';

const authRouter = new Hono();

// Demo credentials (hardcoded for V1)
const DEMO_USERS = {
  'demo@aramis.ai': 'demo123',
  'admin@aramis.ai': 'admin123',
};

// POST /auth/login
authRouter.post('/login', async (c) => {
  try {
    let body: unknown;
    try {
      body = await c.req.json();
    } catch (e) {
      return c.json(
        {
          error: {
            type: 'validation_error',
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid request body',
            timestamp: new Date().toISOString(),
          },
        },
        400
      );
    }

    const bodyObj = body as any;
    const email = bodyObj?.email;
    const password = bodyObj?.password;

    if (!email || typeof email !== 'string' || !password || typeof password !== 'string') {
      return c.json(
        {
          error: {
            type: 'validation_error',
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid email or password format',
            timestamp: new Date().toISOString(),
          },
        },
        400
      );
    }

    // Verify credentials
    const correctPassword = DEMO_USERS[email as keyof typeof DEMO_USERS];
    if (!correctPassword || correctPassword !== password) {
      return c.json(
        {
          error: {
            type: 'unauthorized',
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid email or password',
            timestamp: new Date().toISOString(),
          },
        },
        401
      );
    }

    // Create session token (in V1, just a simple string; in V2 use JWT)
    const token = `session_${Date.now()}_${Math.random().toString(36)}`;

    // Set secure session cookie
    setCookie(c, 'session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'Lax',
      maxAge: 7 * 24 * 60 * 60, // 7 days
    });

    return c.json(
      {
        user: {
          id: email === 'admin@aramis.ai' ? 'admin-1' : 'demo-1',
          email,
          role: email === 'admin@aramis.ai' ? 'admin' : 'demo_user',
        },
        token,
      },
      200
    );
  } catch (error) {
    return c.json(
      {
        error: {
          type: 'internal_server_error',
          code: 'LOGIN_FAILED',
          message: 'Login failed',
          timestamp: new Date().toISOString(),
        },
      },
      500
    );
  }
});

// POST /auth/logout
authRouter.post('/logout', (c) => {
  try {
    deleteCookie(c, 'session');

    return c.json(
      {
        success: true,
      },
      200
    );
  } catch (error) {
    return c.json(
      {
        error: {
          type: 'internal_server_error',
          code: 'LOGOUT_FAILED',
          message: 'Logout failed',
          timestamp: new Date().toISOString(),
        },
      },
      500
    );
  }
});

export default authRouter;
