import {
  DATASET_UPLOAD_DEFAULT_MAX_BYTES,
  formatDatasetUploadLimitLabel,
  validateDatasetUploadCandidate,
  type DatasetUploadFileLike,
} from '@aramis/shared';

export const DATASET_UPLOAD_MAX_BYTES = DATASET_UPLOAD_DEFAULT_MAX_BYTES;
export const DATASET_UPLOAD_MAX_LABEL = formatDatasetUploadLimitLabel(DATASET_UPLOAD_MAX_BYTES);

export function validateDatasetUploadFile(
  file: DatasetUploadFileLike
): string | null {
  return validateDatasetUploadCandidate(file, DATASET_UPLOAD_MAX_BYTES);
}

export function pickDemoDatasets<T extends { isDemo?: boolean }>(datasets: T[]): T[] {
  return datasets.filter((dataset) => dataset.isDemo === true).slice(0, 3);
}
