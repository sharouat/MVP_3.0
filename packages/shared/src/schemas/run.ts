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

export const AramisRunProfileSchema = z.enum([
  'aramis_light',
  'aramis_standard',
  'aramis_advanced',
]);

export type AramisRunProfile = z.infer<typeof AramisRunProfileSchema>;

export const CvStrategySchema = z.enum(['automatic']);

export type CvStrategy = z.infer<typeof CvStrategySchema>;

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
  test_dataset_id: z.string().uuid().nullable().optional(),
  target_column: z.string().min(1),
  id_column: z.string().optional(),
  task_type: TaskTypeSchema,
  metric: z.string().min(1),
  cv_strategy: CvStrategySchema,
  model_families: z.array(AramisRunProfileSchema).min(1),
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

export const RUN_FORM_FIELDS = [
  'projectId',
  'trainDatasetId',
  'testDatasetId',
  'targetColumn',
  'taskType',
  'metric',
  'cvStrategy',
  'modelFamilies',
] as const;

export const RunFormDataSchema = z.object({
  projectId: z.string().min(1),
  trainDatasetId: z.string().uuid(),
  testDatasetId: z.union([z.string().uuid(), z.literal('')]),
  targetColumn: z.string().min(1),
  taskType: TaskTypeSchema,
  metric: z.string().min(1),
  cvStrategy: CvStrategySchema,
  modelFamilies: z.array(AramisRunProfileSchema).min(1),
});

export type RunFormData = z.infer<typeof RunFormDataSchema>;

export const WebRunSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  trainDatasetId: z.string(),
  trainDatasetName: z.string().nullable(),
  testDatasetId: z.string().nullable(),
  targetColumn: z.string(),
  taskType: TaskTypeSchema,
  metric: z.string(),
  cvStrategy: CvStrategySchema.or(z.string()),
  modelFamilies: z.array(z.string()),
  status: RunStatusSchema,
  bestScore: z.number().nullable(),
  progressPercent: z.number().nullable(),
  currentPhase: z.string().nullable(),
  errorCode: z.string().nullable(),
  errorMessage: z.string().nullable(),
  etaRemainingSeconds: z.number().nullable(),
  etaTotalSeconds: z.number().nullable(),
  etaConfidence: ConfidenceLevelSchema.nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type WebRun = z.infer<typeof WebRunSchema>;

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asNullableString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function asNullableNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function readField(raw: Record<string, unknown>, camel: string, snake: string): unknown {
  return raw[camel] ?? raw[snake];
}

export function mapRunApiToWeb(raw: Record<string, unknown>): WebRun {
  const mapped: WebRun = {
    id: asString(raw.id),
    projectId: asString(readField(raw, 'projectId', 'project_id')),
    trainDatasetId: asString(readField(raw, 'trainDatasetId', 'train_dataset_id')),
    trainDatasetName: asNullableString(readField(raw, 'trainDatasetName', 'train_dataset_name')),
    testDatasetId: asNullableString(readField(raw, 'testDatasetId', 'test_dataset_id')),
    targetColumn: asString(readField(raw, 'targetColumn', 'target_column')),
    taskType: TaskTypeSchema.parse(readField(raw, 'taskType', 'task_type')),
    metric: asString(raw.metric),
    cvStrategy: asString(readField(raw, 'cvStrategy', 'cv_strategy'), 'automatic'),
    modelFamilies: Array.isArray(readField(raw, 'modelFamilies', 'model_families'))
      ? (readField(raw, 'modelFamilies', 'model_families') as string[])
      : [],
    status: RunStatusSchema.parse(raw.status),
    bestScore: asNullableNumber(readField(raw, 'bestScore', 'best_score')),
    progressPercent: asNullableNumber(readField(raw, 'progressPercent', 'progress_percent')),
    currentPhase: asNullableString(readField(raw, 'currentPhase', 'current_phase')),
    errorCode: asNullableString(readField(raw, 'errorCode', 'error_code')),
    errorMessage: asNullableString(readField(raw, 'errorMessage', 'error_message')),
    etaRemainingSeconds: asNullableNumber(readField(raw, 'etaRemainingSeconds', 'eta_remaining_seconds')),
    etaTotalSeconds: asNullableNumber(readField(raw, 'etaTotalSeconds', 'eta_total_seconds')),
    etaConfidence: readField(raw, 'etaConfidence', 'eta_confidence') == null
      ? null
      : ConfidenceLevelSchema.parse(readField(raw, 'etaConfidence', 'eta_confidence')),
    createdAt: asString(readField(raw, 'createdAt', 'created_at')),
    updatedAt: asString(readField(raw, 'updatedAt', 'updated_at')),
  };

  return WebRunSchema.parse(mapped);
}

export const ArtifactSchema = z.object({
  id: z.string(),
  type: z.string(),
  storage_key: z.string(),
  content_type: z.string(),
  size_bytes: z.number(),
  created_at: z.string(),
  source_phase: z.string().optional(),
  download_url: z.string().optional(),
});

export type Artifact = z.infer<typeof ArtifactSchema>;

export const TopFeatureSchema = z.object({
  rank: z.number(),
  name: z.string(),
  scenario: z.string(),
  delta_cv: z.number(),
  model: z.string(),
});

export type TopFeature = z.infer<typeof TopFeatureSchema>;

export const ResultsSchema = z.object({
  id: z.string(),
  status: z.string(),
  best_score: z.number().nullable(),
  baseline_score: z.number().nullable(),
  model_scores: z.record(z.number()).nullable(),
  model_stds: z.record(z.number()).nullable(),
  n_train: z.number().nullable(),
  n_test: z.number().nullable(),
  repro_seed: z.number().nullable(),
  top_features: z.array(TopFeatureSchema).nullable(),
  holdout_score: z.number().nullable(),
  phase2_confirmed_count: z.number().nullable(),
  phase2_rejected_count: z.number().nullable(),
  failed_candidates_count: z.number().nullable(),
  diagnostics: z
    .object({
      excluded_count: z.number(),
      failures_by_reason: z.record(z.number()),
      exclusions_by_reason: z.record(z.number()),
    })
    .nullable(),
  candidates_evaluated: z.number().nullable(),
  created_at: z.string(),
  started_at: z.string().nullable(),
  completed_at: z.string().nullable(),
  artifacts: z.array(ArtifactSchema),
});

export type Results = z.infer<typeof ResultsSchema>;

export const PhaseSchema = z.object({
  phase_code: z.string(),
  status: z.enum(['pending', 'running', 'completed', 'failed', 'skipped']),
  started_at: z.string().nullable(),
  finished_at: z.string().nullable(),
  duration_ms: z.number().nullable(),
  estimated_ms: z.number().nullable(),
  candidates_count: z.number().nullable().optional(),
});

export type Phase = z.infer<typeof PhaseSchema>;

export const ViewBlockSourceSchema = z.enum([
  'backend',
  'derived',
  'proxy',
  'decorative',
  'unavailable',
]);

export type ViewBlockSource = z.infer<typeof ViewBlockSourceSchema>;

export const DeepDiveSummaryCardSchema = z.object({
  id: z.string(),
  label: z.string(),
  value: z.string(),
  source: ViewBlockSourceSchema,
  note: z.string().nullable().optional(),
});

export type DeepDiveSummaryCard = z.infer<typeof DeepDiveSummaryCardSchema>;

export const DeepDiveDetailSchema = z.object({
  label: z.string(),
  value: z.string(),
});

export type DeepDiveDetail = z.infer<typeof DeepDiveDetailSchema>;

export const DeepDiveBlockSchema = z.object({
  id: z.string(),
  title: z.string(),
  source: ViewBlockSourceSchema,
  summary: z.string(),
  details: z.array(DeepDiveDetailSchema),
  note: z.string().nullable().optional(),
});

export type DeepDiveBlock = z.infer<typeof DeepDiveBlockSchema>;

const DeepDiveDtoBaseSchema = z.object({
  run_id: z.string(),
  status: RunStatusSchema,
  title: z.string(),
  subtitle: z.string(),
  metric: z.string(),
  task_type: TaskTypeSchema,
  summary_cards: z.array(DeepDiveSummaryCardSchema),
  blocks: z.array(DeepDiveBlockSchema),
});

export const AccuracyViewDtoSchema = DeepDiveDtoBaseSchema.extend({
  page: z.literal('accuracy'),
});

export type AccuracyViewDto = z.infer<typeof AccuracyViewDtoSchema>;

export const ChampionViewDtoSchema = DeepDiveDtoBaseSchema.extend({
  page: z.literal('champion'),
});

export type ChampionViewDto = z.infer<typeof ChampionViewDtoSchema>;

export const PerformanceViewDtoSchema = DeepDiveDtoBaseSchema.extend({
  page: z.literal('performance'),
});

export type PerformanceViewDto = z.infer<typeof PerformanceViewDtoSchema>;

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
