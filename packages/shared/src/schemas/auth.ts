import { z } from 'zod';

/**
 * Auth schemas for login/logout
 */

export const AuthStateSchema = z.enum(['loading', 'authenticated', 'anonymous', 'degraded']);

export type AuthState = z.infer<typeof AuthStateSchema>;

export const AuthErrorCodeSchema = z.enum(['NO_SESSION', 'INVALID_SESSION', 'AUTH_ERROR']);

export type AuthErrorCode = z.infer<typeof AuthErrorCodeSchema>;

export const AuthUserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  role: z.enum(['admin', 'demo_user']),
});

export type AuthUser = z.infer<typeof AuthUserSchema>;

export const LoginRequestSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password required'),
});

export type LoginRequest = z.infer<typeof LoginRequestSchema>;

export const LoginResponseSchema = z.object({
  user: AuthUserSchema,
  token: z.string(),
});

export type LoginResponse = z.infer<typeof LoginResponseSchema>;

export const AuthMeResponseSchema = z.object({
  user: AuthUserSchema,
});

export type AuthMeResponse = z.infer<typeof AuthMeResponseSchema>;

export const LogoutRequestSchema = z.object({});

export type LogoutRequest = z.infer<typeof LogoutRequestSchema>;

export const LogoutResponseSchema = z.object({
  success: z.boolean(),
});

export type LogoutResponse = z.infer<typeof LogoutResponseSchema>;
