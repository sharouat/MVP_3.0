/**
 * Authentication Routes
 * POST /auth/login
 * POST /auth/logout
 * GET /auth/me
 */

import { Hono } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import { verifyCredentials, createSession, getSessionUser, deleteSession, type User } from '../services/auth-service';
import { requireAuth } from '../middleware/auth';

const authRouter = new Hono();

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

    // Verify credentials from database
    const user = await verifyCredentials(email, password);
    if (!user) {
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

    // Create session
    const token = await createSession(user.id);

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
          id: user.id,
          email: user.email,
          role: user.role,
        },
        token,
      },
      200
    );
  } catch (error) {
    console.error('Login error:', error);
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

// GET /auth/me
authRouter.get('/me', requireAuth, async (c) => {
  try {
    const user = (c as any).get('user') as User;
    return c.json(
      {
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
        },
      },
      200
    );
  } catch (error) {
    console.error('Get user error:', error);
    return c.json(
      {
        error: {
          type: 'internal_server_error',
          code: 'GET_USER_FAILED',
          message: 'Failed to get user',
          timestamp: new Date().toISOString(),
        },
      },
      500
    );
  }
});

// POST /auth/logout
authRouter.post('/logout', async (c) => {
  try {
    const token = getCookie(c, 'session');
    if (token) {
      await deleteSession(token);
    }

    deleteCookie(c, 'session');

    return c.json(
      {
        success: true,
      },
      200
    );
  } catch (error) {
    console.error('Logout error:', error);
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
