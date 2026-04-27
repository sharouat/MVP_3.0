import {
  READ_ONLY_CV_STRATEGY,
  RUN_PROFILE_OPTIONS,
  RUN_PROFILE_PRESETS,
  TASK_METRIC_OPTIONS,
} from '@aramis/shared';
import type { AramisRunProfile, RunFormData } from '@aramis/shared/schemas';

export {
  READ_ONLY_CV_STRATEGY,
  RUN_PROFILE_OPTIONS,
  RUN_PROFILE_PRESETS,
  TASK_METRIC_OPTIONS,
};

export const METRICS = TASK_METRIC_OPTIONS;

export interface ExpertDraftFields {
  seed?: number;
  time_budget_minutes?: number;
  n_folds?: number;
  enable_ensemble?: boolean;
  // enable_pseudo_labeling intentionally removed — field accepted by API but
  // not forwarded to worker until ARAMIS pseudo_labeling TOML key is confirmed
}

export type RunFormDraftData = Omit<RunFormData, 'trainDatasetId' | 'targetColumn' | 'modelFamilies'> & {
  trainDatasetId: string;
  targetColumn: string;
  modelFamilies: AramisRunProfile[];
} & ExpertDraftFields;

export function createInitialRunFormData(projectId: string = 'default'): RunFormDraftData {
  return {
    projectId,
    trainDatasetId: '',
    testDatasetId: '',
    targetColumn: '',
    taskType: 'classification',
    metric: TASK_METRIC_OPTIONS.classification[0],
    cvStrategy: READ_ONLY_CV_STRATEGY,
    modelFamilies: [],
  };
}
