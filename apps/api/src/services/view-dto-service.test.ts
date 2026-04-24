import { describe, expect, it } from 'vitest';
import { RunStatus } from '@aramis/shared';
import {
  AccuracyViewDtoSchema,
  ChampionViewDtoSchema,
  PerformanceViewDtoSchema,
} from '@aramis/shared/schemas';
import {
  buildAccuracyViewDto,
  buildChampionViewDto,
  buildPerformanceViewDto,
} from './view-dto-service';

const baseRun = {
  id: 'run-1',
  projectId: 'proj-1',
  trainDatasetId: '550e8400-e29b-41d4-a716-446655440000',
  testDatasetId: '',
  targetColumn: 'target',
  taskType: 'classification' as const,
  metric: 'roc_auc',
  cvStrategy: 'automatic',
  modelFamilies: ['aramis_standard'],
  status: RunStatus.COMPLETED,
  best_score: 0.91,
  baseline_score: 0.70,
  model_scores: { aramis_standard: 0.91, aramis_light: 0.87 },
  model_stds: { aramis_standard: 0.02 },
  n_train: 1000,
  n_test: 250,
  repro_seed: 42,
  top_features: [
    {
      rank: 1,
      name: 'tenure',
      scenario: 'ADD',
      delta_cv: 0.05,
      model: 'aramis_standard',
    },
  ],
  holdout_score: 0.88,
  phase2_confirmed_count: 3,
  phase2_rejected_count: 1,
  failed_candidates_count: 0,
  diagnostics: null,
  candidatesEvaluated: 15,
  configSnapshot: {},
  startedAt: new Date('2026-04-23T10:00:00Z'),
  createdAt: new Date('2026-04-23T09:55:00Z'),
  updatedAt: new Date('2026-04-23T10:20:00Z'),
};

describe('view-dto-service', () => {
  it('builds an accuracy DTO with explicit unavailable/proxy semantics', () => {
    const dto = buildAccuracyViewDto(baseRun);

    expect(() => AccuracyViewDtoSchema.parse(dto)).not.toThrow();
    expect(dto.page).toBe('accuracy');
    expect(dto.blocks.find((block) => block.id === 'trajectory')?.source).toBe('unavailable');
  });

  it('builds a champion DTO without pretending proxy blocks are backend facts', () => {
    const dto = buildChampionViewDto(baseRun);

    expect(() => ChampionViewDtoSchema.parse(dto)).not.toThrow();
    expect(dto.blocks.find((block) => block.id === 'confusion_matrix')?.source).toBe('proxy');
    expect(dto.blocks.find((block) => block.id === 'feature_explanations')?.source).toBe('proxy');
  });

  it('builds a performance DTO that marks leaderboard as backend and curves as unavailable', () => {
    const dto = buildPerformanceViewDto(baseRun);

    expect(() => PerformanceViewDtoSchema.parse(dto)).not.toThrow();
    expect(dto.blocks.find((block) => block.id === 'leaderboard')?.source).toBe('backend');
    expect(dto.blocks.find((block) => block.id === 'roc_curve')?.source).toBe('unavailable');
  });

  it('uses minimization order for regression champions and leaderboards', () => {
    const regressionRun = {
      ...baseRun,
      taskType: 'regression' as const,
      metric: 'rmse',
      best_score: 0.12,
      baseline_score: 0.45,
      model_scores: { aramis_standard: 0.30, aramis_light: 0.12, aramis_advanced: 0.45 },
    };

    const championDto = buildChampionViewDto(regressionRun);
    const performanceDto = buildPerformanceViewDto(regressionRun);
    const leaderboard = performanceDto.blocks.find((block) => block.id === 'leaderboard');

    expect(championDto.summary_cards.find((card) => card.id === 'champion_score')?.note).toBe(
      'aramis_light'
    );
    expect(championDto.summary_cards.find((card) => card.id === 'baseline_gap')?.value).toBe(
      '0.3300'
    );
    expect(leaderboard?.details.map((detail) => detail.label)).toEqual([
      '#1 aramis_light',
      '#2 aramis_standard',
      '#3 aramis_advanced',
    ]);
  });
});
