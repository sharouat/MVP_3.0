import type { AramisRunProfile, TaskType } from './schemas/index.js';

export const READ_ONLY_CV_STRATEGY = 'automatic' as const;

export const TASK_METRIC_OPTIONS: Record<TaskType, string[]> = {
  classification: ['roc_auc', 'accuracy', 'f1'],
  regression: ['rmse', 'mae', 'smape', 'rmsle', 'r2'],
};

export interface RunProfileOption {
  value: AramisRunProfile;
  label: string;
  description: string;
  estimatedMinutes: number;
  icon: string;
}

export const RUN_PROFILE_OPTIONS: RunProfileOption[] = [
  {
    value: 'aramis_light',
    label: 'Light',
    description: 'Fast deterministic baseline with the light ARAMIS search profile.',
    estimatedMinutes: 2,
    icon: 'bolt',
  },
  {
    value: 'aramis_standard',
    label: 'Standard',
    description: 'Balanced ARAMIS search profile for default production experiments.',
    estimatedMinutes: 5,
    icon: 'check_circle',
  },
  {
    value: 'aramis_advanced',
    label: 'Advanced',
    description: 'Most exhaustive ARAMIS search profile currently supported by the worker.',
    estimatedMinutes: 12,
    icon: 'biotech',
  },
];

export interface RunProfilePreset {
  label: string;
  description: string;
  profile: AramisRunProfile;
  estimatedMinutes: number;
  icon: string;
}

export const RUN_PROFILE_PRESETS: Record<'fast' | 'balanced' | 'exploration', RunProfilePreset> = {
  fast: {
    label: 'Fast',
    description: 'Prioritize short turnaround with the ARAMIS light profile.',
    profile: 'aramis_light',
    estimatedMinutes: 2,
    icon: 'bolt',
  },
  balanced: {
    label: 'Balanced',
    description: 'Use the standard ARAMIS profile for the default quality/speed tradeoff.',
    profile: 'aramis_standard',
    estimatedMinutes: 5,
    icon: 'check_circle',
  },
  exploration: {
    label: 'Exploration',
    description: 'Use the advanced ARAMIS profile when deeper search is worth the cost.',
    profile: 'aramis_advanced',
    estimatedMinutes: 12,
    icon: 'biotech',
  },
};

export const LEGACY_UNSUPPORTED_MODEL_BACKENDS = [
  'xgboost',
  'lightgbm',
  'neural_network',
  'svm',
] as const;
