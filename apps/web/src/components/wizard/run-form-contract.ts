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

export type RunFormDraftData = Omit<RunFormData, 'trainDatasetId' | 'targetColumn' | 'modelFamilies'> & {
  trainDatasetId: string;
  targetColumn: string;
  modelFamilies: AramisRunProfile[];
};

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
