import { z } from 'zod';

/**
 * Run schemas - core run model and API contracts
 */

export const RunStatusSchema = z.enum([
  'CREATED',
  'QUEUED',
  'RUNNING',
  'COMPLETED',
  'FAILED',
  'CANCELLED',
]);

export type RunStatus = z.infer<typeof RunStatusSchema>;

export const TaskTypeSchema = z.enum(['classification', 'regression']);

export type TaskType = z.infer<typeof TaskTypeSchema>;

export const ConfidenceLevelSchema = z.enum(['high', 'medium', 'low', 'none']);

export type ConfidenceLevel = z.infer<typeof ConfidenceLevelSchema>;

export const RunSchema = z.object({
  id: z.string().uuid(),
  project_id: z.string().uuid(),
  created_by: z.string().uuid(),
  status: RunStatusSchema,
  task_type: TaskTypeSchema,
  metric: z.string(),
  progress_percent: z.number().min(0).max(100),
  eta_total_seconds: z.number().positive().nullable(),
  eta_remaining_seconds: z.number().positive().nullable(),
  eta_confidence: ConfidenceLevelSchema,
  started_at: z.string().datetime().nullable(),
  finished_at: z.string().datetime().nullable(),
  current_phase: z.string().nullable(),
  error_code: z.string().nullable(),
  error_message: z.string().nullable(),
  best_score: z.number().nullable(),
  config_snapshot_json: z.record(z.any()),
  created_at: z.string().datetime(),
});

export type Run = z.infer<typeof RunSchema>;

export const CreateRunRequestSchema = z.object({
  train_dataset_id: z.string().uuid(),
  test_dataset_id: z.string().uuid(),
  target_column: z.string(),
  id_column: z.string().optional(),
  task_type: TaskTypeSchema,
  metric: z.string(),
  cv_strategy: z.string(),
  model_families: z.array(z.string()),
  // Expert mode fields (optional)
  n_folds: z.number().int().min(2).max(20).optional(),
  seed: z.number().int().optional(),
  enable_pseudo_labeling: z.boolean().optional(),
  enable_ensemble: z.boolean().optional(),
  enable_residual_stacking: z.boolean().optional(),
  enable_target_encoding: z.boolean().optional(),
  max_models_per_family: z.number().int().min(1).optional(),
  time_budget_minutes: z.number().positive().optional(),
  custom_preprocessing: z.string().optional(),
});

export type CreateRunRequest = z.infer<typeof CreateRunRequestSchema>;

export const RunListResponseSchema = z.array(RunSchema);

export type RunListResponse = z.infer<typeof RunListResponseSchema>;

export const RunDetailResponseSchema = RunSchema.extend({
  steps: z
    .array(
      z.object({
        id: z.string().uuid(),
        run_id: z.string().uuid(),
        phase_code: z.string(),
        status: z.enum(['pending', 'running', 'completed', 'failed', 'skipped']),
        started_at: z.string().datetime().nullable(),
        finished_at: z.string().datetime().nullable(),
        duration_ms: z.number().nullable(),
      })
    )
    .optional(),
});

export type RunDetailResponse = z.infer<typeof RunDetailResponseSchema>;
