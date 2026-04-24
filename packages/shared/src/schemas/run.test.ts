import { describe, expect, it } from 'vitest';
import {
  AccuracyViewDtoSchema,
  ChampionViewDtoSchema,
  CreateRunRequestSchema,
  PerformanceViewDtoSchema,
  RUN_FORM_FIELDS,
  RunFormDataSchema,
  ResultsSchema,
  mapRunApiToWeb,
} from './run';

const trainDatasetId = '550e8400-e29b-41d4-a716-446655440000';
const testDatasetId = '550e8400-e29b-41d4-a716-446655440001';

describe('shared run contracts', () => {
  it('accepts create-run requests without a test dataset', () => {
    const parsed = CreateRunRequestSchema.parse({
      train_dataset_id: trainDatasetId,
      target_column: 'target',
      task_type: 'classification',
      metric: 'roc_auc',
      cv_strategy: 'automatic',
      model_families: ['aramis_standard'],
    });

    expect(parsed.test_dataset_id).toBeUndefined();
  });

  it('accepts null test_dataset_id for create-run requests', () => {
    const parsed = CreateRunRequestSchema.parse({
      train_dataset_id: trainDatasetId,
      test_dataset_id: null,
      target_column: 'target',
      task_type: 'regression',
      metric: 'rmse',
      cv_strategy: 'automatic',
      model_families: ['aramis_light'],
    });

    expect(parsed.test_dataset_id).toBeNull();
  });

  it('rejects unsupported UI model families at the shared boundary', () => {
    const result = CreateRunRequestSchema.safeParse({
      train_dataset_id: trainDatasetId,
      target_column: 'target',
      task_type: 'classification',
      metric: 'roc_auc',
      cv_strategy: 'automatic',
      model_families: ['xgboost'],
    });

    expect(result.success).toBe(false);
  });

  it('maps mixed API run casing to the web run contract', () => {
    const mapped = mapRunApiToWeb({
      id: 'run-1',
      project_id: 'project-1',
      train_dataset_id: trainDatasetId,
      train_dataset_name: 'train.csv',
      test_dataset_id: null,
      target_column: 'target',
      task_type: 'classification',
      metric: 'roc_auc',
      cv_strategy: 'automatic',
      model_families: ['aramis_standard'],
      status: 'QUEUED',
      best_score: 0,
      progress_percent: 12,
      current_phase: 'PHASE0',
      error_code: 'EXECUTION_FAILED',
      error_message: 'Worker exited before producing final metrics',
      eta_remaining_seconds: 60,
      eta_total_seconds: 120,
      eta_confidence: 'medium',
      created_at: '2026-04-23T10:00:00.000Z',
      updated_at: '2026-04-23T10:01:00.000Z',
    });

    expect(mapped.bestScore).toBe(0);
    expect(mapped.projectId).toBe('project-1');
    expect(mapped.testDatasetId).toBeNull();
    expect(mapped.errorCode).toBe('EXECUTION_FAILED');
    expect(mapped.errorMessage).toBe('Worker exited before producing final metrics');
  });

  it('defines the active run form fields for matrix coverage', () => {
    expect(RUN_FORM_FIELDS).toEqual([
      'projectId',
      'trainDatasetId',
      'testDatasetId',
      'targetColumn',
      'taskType',
      'metric',
      'cvStrategy',
      'modelFamilies',
    ]);

    expect(() =>
      RunFormDataSchema.parse({
        projectId: 'default',
        trainDatasetId,
        testDatasetId: '',
        targetColumn: 'target',
        taskType: 'classification',
        metric: 'roc_auc',
        cvStrategy: 'automatic',
        modelFamilies: ['aramis_standard'],
      })
    ).not.toThrow();
  });

  it('validates results and accuracy DTO payloads', () => {
    expect(() =>
      ResultsSchema.parse({
        id: 'run-1',
        status: 'COMPLETED',
        best_score: 0.91,
        baseline_score: 0.7,
        model_scores: { aramis_standard: 0.91 },
        model_stds: null,
        n_train: 100,
        n_test: null,
        repro_seed: 42,
        top_features: null,
        holdout_score: null,
        phase2_confirmed_count: null,
        phase2_rejected_count: null,
        failed_candidates_count: null,
        diagnostics: null,
        candidates_evaluated: 15,
        created_at: '2026-04-23T10:00:00.000Z',
        started_at: null,
        completed_at: null,
        artifacts: [],
      })
    ).not.toThrow();

    expect(() =>
      AccuracyViewDtoSchema.parse({
        page: 'accuracy',
        run_id: 'run-1',
        status: 'COMPLETED',
        title: 'Accuracy',
        subtitle: 'Dedicated accuracy view',
        metric: 'roc_auc',
        task_type: 'classification',
        summary_cards: [
          {
            id: 'best_score',
            label: 'Best score',
            value: '0.9100',
            source: 'backend',
          },
        ],
        blocks: [
          {
            id: 'trajectory',
            title: 'Training trajectory',
            source: 'unavailable',
            summary: 'Backend does not expose per-iteration training history.',
            details: [],
          },
        ],
      })
    ).not.toThrow();

    expect(() =>
      ChampionViewDtoSchema.parse({
        page: 'champion',
        run_id: 'run-1',
        status: 'COMPLETED',
        title: 'Champion',
        subtitle: 'Dedicated champion view',
        metric: 'roc_auc',
        task_type: 'classification',
        summary_cards: [
          {
            id: 'champion_score',
            label: 'Champion score',
            value: '0.9100',
            source: 'backend',
          },
        ],
        blocks: [
          {
            id: 'confusion_matrix',
            title: 'Confusion matrix',
            source: 'proxy',
            summary: 'Estimated from aggregate scores only.',
            details: [
              { label: 'Source', value: 'proxy' },
            ],
          },
        ],
      })
    ).not.toThrow();

    expect(() =>
      PerformanceViewDtoSchema.parse({
        page: 'performance',
        run_id: 'run-1',
        status: 'COMPLETED',
        title: 'Performance',
        subtitle: 'Dedicated performance view',
        metric: 'roc_auc',
        task_type: 'classification',
        summary_cards: [
          {
            id: 'public_score',
            label: 'Public score',
            value: '0.8800',
            source: 'backend',
          },
        ],
        blocks: [
          {
            id: 'roc_curve',
            title: 'ROC curve',
            source: 'unavailable',
            summary: 'Backend does not serialize the ROC coordinates.',
            details: [],
          },
        ],
      })
    ).not.toThrow();
  });
});
