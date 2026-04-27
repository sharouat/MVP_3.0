/**
 * Unit tests: Parameter Validation
 * Tests YAML requirement: all 8 standard fields required + validation rules
 *
 * Standard mode required fields:
 * - train_dataset_id (UUID)
 * - test_dataset_id (UUID, nullable/optional)
 * - target_column (string, not empty)
 * - id_column (optional string)
 * - task_type (enum: classification | regression)
 * - metric (string, not empty)
 * - cv_strategy (enum: automatic)
 * - model_families (non-empty array of AramisRunProfile)
 */

import { describe, it, expect } from 'vitest';
import { validateRunParameters } from './parameter-validation';

// Valid test data
const validUUID = '550e8400-e29b-41d4-a716-446655440000';
const validParams = {
  train_dataset_id: validUUID,
  test_dataset_id: validUUID,
  target_column: 'customer_churn',
  id_column: 'customer_id',
  task_type: 'classification' as const,
  metric: 'auc',
  cv_strategy: 'automatic' as const,
  model_families: ['aramis_standard' as const, 'aramis_advanced' as const],
};

describe('Parameter Validation', () => {
  describe('Valid parameters', () => {
    it('accepts valid standard mode parameters', () => {
      const result = validateRunParameters(validParams);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual(validParams);
      }
    });

    it('accepts valid parameters without id_column', () => {
      const { id_column, ...params } = validParams;

      const result = validateRunParameters(params);
      expect(result.success).toBe(true);
    });

    it('accepts null test_dataset_id', () => {
      const params = { ...validParams, test_dataset_id: null };
      const result = validateRunParameters(params);
      expect(result.success).toBe(true);
    });
  });

  describe('Missing required fields', () => {
    it('rejects missing train_dataset_id', () => {
      const { train_dataset_id, ...params } = validParams;

      const result = validateRunParameters(params as any);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors.find((e) => e.field === 'train_dataset_id')).toBeDefined();
      }
    });

    it('rejects missing target_column', () => {
      const { target_column, ...params } = validParams;

      const result = validateRunParameters(params as any);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors.find((e) => e.field === 'target_column')).toBeDefined();
      }
    });

    it('rejects missing task_type', () => {
      const { task_type, ...params } = validParams;

      const result = validateRunParameters(params as any);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors.find((e) => e.field === 'task_type')).toBeDefined();
      }
    });

    it('rejects missing metric', () => {
      const { metric, ...params } = validParams;

      const result = validateRunParameters(params as any);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors.find((e) => e.field === 'metric')).toBeDefined();
      }
    });

    it('rejects missing cv_strategy', () => {
      const { cv_strategy, ...params } = validParams;

      const result = validateRunParameters(params as any);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors.find((e) => e.field === 'cv_strategy')).toBeDefined();
      }
    });

    it('rejects missing model_families', () => {
      const { model_families, ...params } = validParams;

      const result = validateRunParameters(params as any);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors.find((e) => e.field === 'model_families')).toBeDefined();
      }
    });
  });

  describe('Type validation', () => {
    it('rejects invalid UUID for train_dataset_id', () => {
      const result = validateRunParameters({
        ...validParams,
        train_dataset_id: 'not-a-uuid',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors.find((e) => e.field === 'train_dataset_id')).toBeDefined();
      }
    });

    it('rejects empty target_column', () => {
      const result = validateRunParameters({
        ...validParams,
        target_column: '',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors.find((e) => e.field === 'target_column')).toBeDefined();
      }
    });

    it('rejects invalid task_type', () => {
      const result = validateRunParameters({
        ...validParams,
        task_type: 'invalid_type' as any,
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors.find((e) => e.field === 'task_type')).toBeDefined();
      }
    });

    it('rejects empty metric', () => {
      const result = validateRunParameters({
        ...validParams,
        metric: '',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors.find((e) => e.field === 'metric')).toBeDefined();
      }
    });

    it('rejects invalid cv_strategy', () => {
      const result = validateRunParameters({
        ...validParams,
        cv_strategy: 'stratified_kfold' as any,
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors.find((e) => e.field === 'cv_strategy')).toBeDefined();
      }
    });

    it('rejects empty model_families array', () => {
      const result = validateRunParameters({
        ...validParams,
        model_families: [],
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors.find((e) => e.field === 'model_families')).toBeDefined();
      }
    });

    it('rejects invalid model_families values', () => {
      const result = validateRunParameters({
        ...validParams,
        model_families: ['invalid_family'] as any,
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors.find((e) => e.field === 'model_families.0')).toBeDefined();
      }
    });
  });
});
