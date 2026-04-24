/**
 * Parameter Validation
 * Validates run configuration using the shared API contract.
 */

import { CreateRunRequestSchema } from '@aramis/shared/schemas';

export interface ValidationError {
  field: string;
  message: string;
}

export interface ValidationResult {
  success: boolean;
  data?: Record<string, any>;
  errors: ValidationError[];
}

function collectErrors(issues: Array<{ path: Array<string | number>; message: string }>): ValidationError[] {
  return issues.map((issue) => ({
    field: issue.path.join('.') || 'unknown',
    message: issue.message,
  }));
}

/**
 * Validate run parameters.
 * Collects all validation errors at once (not fail-fast).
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

  return {
    success: false,
    errors: collectErrors(result.error.issues),
  };
}

/**
 * Check if a field has a validation error.
 */
export function hasFieldError(errors: ValidationError[], field: string): boolean {
  return errors.some((e) => e.field === field);
}

/**
 * Get error message for a specific field.
 */
export function getFieldError(errors: ValidationError[], field: string): string | null {
  const error = errors.find((e) => e.field === field);
  return error?.message ?? null;
}

/**
 * Validate only the required standard-mode fields.
 */
export function validateStandardModeFields(data: unknown): ValidationResult {
  const StandardModeSchema = CreateRunRequestSchema.pick({
    train_dataset_id: true,
    test_dataset_id: true,
    target_column: true,
    id_column: true,
    task_type: true,
    metric: true,
    cv_strategy: true,
    model_families: true,
  });

  const result = StandardModeSchema.safeParse(data);

  if (result.success) {
    return {
      success: true,
      data: result.data as Record<string, any>,
      errors: [],
    };
  }

  return {
    success: false,
    errors: collectErrors(result.error.issues),
  };
}
