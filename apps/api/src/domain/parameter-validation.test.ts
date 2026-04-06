/**
 * Unit tests: Parameter Validation
 * Tests YAML requirement: all 8 standard fields required + validation rules
 *
 * Standard mode required fields:
 * - train_dataset_id (UUID)
 * - test_dataset_id (UUID)
 * - target_column (string, not empty)
 * - id_column (optional string)
 * - task_type (enum: classification | regression)
 * - metric (string, not empty)
 * - cv_strategy (string, not empty)
 * - model_families (non-empty array of strings)
 */

import { describe, it, expect } from 'vitest';
import { validateRunParameters, ValidationError } from './parameter-validation';

// Valid test data
const validUUID = '550e8400-e29b-41d4-a716-446655440000';
const validParams = {
  train_dataset_id: validUUID,
  test_dataset_id: validUUID,
  target_column: 'customer_churn',
  id_column: 'customer_id',
  task_type: 'classification' as const,
  metric: 'auc',
  cv_strategy: 'stratified_kfold',
  model_families: ['logistic_regression', 'xgboost'],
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
      const params = { ...validParams };
      delete params.id_column;

      const result = validateRunParameters(params);
      expect(result.success).toBe(true);
    });
  });

  describe('Missing required fields', () => {
    it('rejects missing train_dataset_id', () => {
      const params = { ...validParams };
      delete params.train_dataset_id;

      const result = validateRunParameters(params);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors.find((e) => e.field === 'train_dataset_id')).toBeDefined();
      }
    });

    it('rejects missing test_dataset_id', () => {
      const params = { ...validParams };
      delete params.test_dataset_id;

      const result = validateRunParameters(params);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors.find((e) => e.field === 'test_dataset_id')).toBeDefined();
      }
    });

    it('rejects missing target_column', () => {
      const params = { ...validParams };
      delete params.target_column;

      const result = validateRunParameters(params);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors.find((e) => e.field === 'target_column')).toBeDefined();
      }
    });

    it('rejects missing task_type', () => {
      const params = { ...validParams };
      delete params.task_type;

      const result = validateRunParameters(params);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors.find((e) => e.field === 'task_type')).toBeDefined();
      }
    });

    it('rejects missing metric', () => {
      const params = { ...validParams };
      delete params.metric;

      const result = validateRunParameters(params);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors.find((e) => e.field === 'metric')).toBeDefined();
      }
    });

    it('rejects missing cv_strategy', () => {
      const params = { ...validParams };
      delete params.cv_strategy;

      const result = validateRunParameters(params);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors.find((e) => e.field === 'cv_strategy')).toBeDefined();
      }
    });

    it('rejects missing model_families', () => {
      const params = { ...validParams };
      delete params.model_families;

      const result = validateRunParameters(params);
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

    it('rejects invalid UUID for test_dataset_id', () => {
      const result = validateRunParameters({
        ...validParams,
        test_dataset_id: 'invalid',
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors.find((e) => e.field === 'test_dataset_id')).toBeDefined();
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

    it('rejects empty cv_strategy', () => {
      const result = validateRunParameters({
        ...validParams,
        cv_strategy: '',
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

    it('rejects model_families that is not an array', () => {
      const result = validateRunParameters({
        ...validParams,
        model_families: 'xgboost' as any,
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors.find((e) => e.field === 'model_families')).toBeDefined();
      }
    });
  });

  describe('Multiple validation errors', () => {
    it('collects all validation errors at once', () => {
      const result = validateRunParameters({
        train_dataset_id: 'invalid',
        test_dataset_id: 'invalid',
        target_column: '',
        task_type: 'invalid' as any,
        metric: '',
        cv_strategy: '',
        model_families: [],
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors.length).toBeGreaterThan(1);
        expect(result.errors.map((e) => e.field)).toEqual(
          expect.arrayContaining([
            'train_dataset_id',
            'test_dataset_id',
            'target_column',
            'task_type',
            'metric',
            'cv_strategy',
            'model_families',
          ])
        );
      }
    });
  });
});
