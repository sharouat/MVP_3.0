/**
 * Parameter Validation
 * Validates all 8 required run configuration fields per YAML specification
 */

import { z } from 'zod';

// Define the schema locally to avoid circular dependencies
const CreateRunRequestSchema = z.object({
  train_dataset_id: z.string().uuid('Invalid dataset ID'),
  test_dataset_id: z.string().uuid('Invalid dataset ID'),
  target_column: z.string().min(1, 'Target column required'),
  id_column: z.string().optional(),
  task_type: z.enum(['classification', 'regression'], {
    errorMap: () => ({ message: 'Must be classification or regression' }),
  }),
  metric: z.string().min(1, 'Metric required'),
  cv_strategy: z.string().min(1, 'CV strategy required'),
  model_families: z.array(z.string()).min(1, 'At least one model family required'),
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

export interface ValidationError {
  field: string;
  message: string;
}

export interface ValidationResult {
  success: boolean;
  data?: Record<string, any>;
  errors: ValidationError[];
}

/**
 * Validate run parameters
 * Collects all validation errors at once (not fail-fast)
 */
export function validateRunParameters(data: unknown): ValidationResult {
  const result = CreateRunRequestSchema.safeParse(data);

  if (result.success) {
    return {
      success: true,
      data: result.data as Record<string, any>,
      errors: [],
    };
  }

  // Collect all validation errors
  const errors: ValidationError[] = [];

  for (const issue of result.error.issues) {
    const field = issue.path.join('.');
    errors.push({
      field: field || 'unknown',
      message: issue.message,
    });
  }

  return {
    success: false,
    errors,
  };
}

/**
 * Check if a field has a validation error
 */
export function hasFieldError(errors: ValidationError[], field: string): boolean {
  return errors.some((e) => e.field === field);
}

/**
 * Get error message for a specific field
 */
export function getFieldError(errors: ValidationError[], field: string): string | null {
  const error = errors.find((e) => e.field === field);
  return error?.message ?? null;
}

/**
 * Validate only the required fields (standard mode)
 * Subset of CreateRunRequestSchema
 */
export function validateStandardModeFields(data: unknown): ValidationResult {
  const StandardModeSchema = z.object({
    train_dataset_id: z.string().uuid('Invalid dataset ID'),
    test_dataset_id: z.string().uuid('Invalid dataset ID'),
    target_column: z.string().min(1, 'Target column required'),
    id_column: z.string().optional(),
    task_type: z.enum(['classification', 'regression'], {
      errorMap: () => ({ message: 'Must be classification or regression' }),
    }),
    metric: z.string().min(1, 'Metric required'),
    cv_strategy: z.string().min(1, 'CV strategy required'),
    model_families: z.array(z.string()).min(1, 'At least one model family required'),
  });

  const result = StandardModeSchema.safeParse(data);

  if (result.success) {
    return {
      success: true,
      data: result.data as Record<string, any>,
      errors: [],
    };
  }

  const errors: ValidationError[] = [];

  for (const issue of result.error.issues) {
    const field = issue.path.join('.');
    errors.push({
      field: field || 'unknown',
      message: issue.message,
    });
  }

  return {
    success: false,
    errors,
  };
}
