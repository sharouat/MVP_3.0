export interface DatasetUploadFileLike {
  name: string;
  size: number;
  type?: string;
}

export const DATASET_UPLOAD_DEFAULT_MAX_BYTES = 500 * 1024 * 1024;

export function formatDatasetUploadLimitLabel(maxBytes: number): string {
  return `${Math.round(maxBytes / (1024 * 1024))} MB`;
}

export function isCsvUploadCandidate(
  file: Pick<DatasetUploadFileLike, 'name' | 'type'>
): boolean {
  const mime = typeof file.type === 'string' ? file.type.toLowerCase() : '';
  const fileName = file.name.toLowerCase();

  return mime === 'text/csv' ||
    mime === 'application/vnd.ms-excel' ||
    fileName.endsWith('.csv');
}

export function validateDatasetUploadCandidate(
  file: DatasetUploadFileLike,
  maxBytes: number = DATASET_UPLOAD_DEFAULT_MAX_BYTES
): string | null {
  if (!isCsvUploadCandidate(file)) {
    return 'Only CSV files are supported.';
  }

  if (file.size > maxBytes) {
    return `File exceeds ${formatDatasetUploadLimitLabel(maxBytes)} limit.`;
  }

  return null;
}
