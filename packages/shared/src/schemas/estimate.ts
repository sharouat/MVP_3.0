import { z } from 'zod';
import { ConfidenceLevelSchema } from './run.js';

/**
 * ETA estimation schemas
 */

export const RunEstimateRequestSchema = z.object({
  train_dataset_id: z.string().uuid(),
  test_dataset_id: z.string().uuid(),
  task_type: z.enum(['classification', 'regression']),
  metric: z.string(),
  model_families: z.array(z.string()),
  enabled_features: z
    .object({
      pseudo_labeling: z.boolean().optional(),
      ensemble: z.boolean().optional(),
      residual_stacking: z.boolean().optional(),
      target_encoding: z.boolean().optional(),
    })
    .optional(),
});

export type RunEstimateRequest = z.infer<typeof RunEstimateRequestSchema>;

export const RunEstimateResponseSchema = z.object({
  estimated_duration: z.object({
    min_seconds: z.number().positive(),
    max_seconds: z.number().positive(),
    point_estimate_seconds: z.number().positive(),
  }),
  confidence: ConfidenceLevelSchema,
  confidence_explanation: z.string(),
  inferred_defaults: z
    .record(
      z.object({
        value: z.any(),
        origin: z.enum(['auto_detected', 'recommended_default']),
        explanation: z.string().optional(),
      })
    )
    .optional(),
  warnings: z.array(z.string()).optional(),
});

export type RunEstimateResponse = z.infer<typeof RunEstimateResponseSchema>;
