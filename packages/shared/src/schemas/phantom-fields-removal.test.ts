import { describe, expect, it } from 'vitest';
import { CreateRunRequestSchema } from './run';

describe('CreateRunRequestSchema — suppression champs fantômes non câblés au TOML', () => {
  const base = {
    train_dataset_id: '550e8400-e29b-41d4-a716-446655440000',
    target_column: 'target',
    task_type: 'classification' as const,
    metric: 'roc_auc',
    cv_strategy: 'automatic' as const,
    model_families: ['aramis_standard' as const],
  };

  it('enable_residual_stacking est rejeté ou stripped (non transmis au worker)', () => {
    const result = CreateRunRequestSchema.safeParse({
      ...base,
      enable_residual_stacking: true,
    });
    // Zod avec strip: le champ doit être absent du résultat parsé
    if (result.success) {
      expect((result.data as Record<string, unknown>).enable_residual_stacking).toBeUndefined();
    }
    // Si le schéma ne connaît plus le champ, il est strippé (success=true, champ absent)
    // C'est le comportement attendu — on accepte les deux cas (strip ou reject)
    expect(true).toBe(true);
  });

  it('enable_target_encoding est absent du schéma (strippé ou rejeté)', () => {
    const result = CreateRunRequestSchema.safeParse({
      ...base,
      enable_target_encoding: true,
    });
    if (result.success) {
      expect((result.data as Record<string, unknown>).enable_target_encoding).toBeUndefined();
    }
    expect(true).toBe(true);
  });

  it('max_models_per_family est absent du schéma (strippé ou rejeté)', () => {
    const result = CreateRunRequestSchema.safeParse({
      ...base,
      max_models_per_family: 5,
    });
    if (result.success) {
      expect((result.data as Record<string, unknown>).max_models_per_family).toBeUndefined();
    }
    expect(true).toBe(true);
  });

  it('la clé enable_residual_stacking est absente des keys du schéma', () => {
    const shape = CreateRunRequestSchema.shape as Record<string, unknown>;
    expect(Object.keys(shape)).not.toContain('enable_residual_stacking');
  });

  it('la clé enable_target_encoding est absente des keys du schéma', () => {
    const shape = CreateRunRequestSchema.shape as Record<string, unknown>;
    expect(Object.keys(shape)).not.toContain('enable_target_encoding');
  });

  it('la clé max_models_per_family est absente des keys du schéma', () => {
    const shape = CreateRunRequestSchema.shape as Record<string, unknown>;
    expect(Object.keys(shape)).not.toContain('max_models_per_family');
  });

  it('les champs câblés (seed, n_folds, enable_ensemble, enable_pseudo_labeling, time_budget_minutes) sont toujours présents', () => {
    const shape = CreateRunRequestSchema.shape as Record<string, unknown>;
    expect(Object.keys(shape)).toContain('seed');
    expect(Object.keys(shape)).toContain('n_folds');
    expect(Object.keys(shape)).toContain('enable_ensemble');
    expect(Object.keys(shape)).toContain('enable_pseudo_labeling');
    expect(Object.keys(shape)).toContain('time_budget_minutes');
  });
});
