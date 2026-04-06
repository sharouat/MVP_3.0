import { z } from 'zod';

/**
 * Error schemas for API responses
 */

export const ErrorResponseSchema = z.object({
  error: z.object({
    type: z.enum([
      'validation_error',
      'input_error',
      'runtime_error',
      'timeout',
      'worker_crash',
      'db_unavailable',
      'missing_artefact',
      'lost_heartbeat',
      'unauthorized',
      'not_found',
      'internal_server_error',
    ]),
    code: z.string(),
    message: z.string(),
    details: z.record(z.any()).optional(),
    timestamp: z.string().datetime(),
  }),
});

export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;

export const ValidationErrorDetailSchema = z.object({
  field: z.string(),
  message: z.string(),
  value: z.any().optional(),
});

export type ValidationErrorDetail = z.infer<typeof ValidationErrorDetailSchema>;

export const BadRequestSchema = ErrorResponseSchema.extend({
  error: ErrorResponseSchema.shape.error.extend({
    type: z.literal('validation_error'),
    details: z.array(ValidationErrorDetailSchema).optional(),
  }),
});

export type BadRequest = z.infer<typeof BadRequestSchema>;
