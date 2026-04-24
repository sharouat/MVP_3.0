import { describe, expect, it } from 'vitest';
import {
  DATASET_UPLOAD_MAX_BYTES,
  pickDemoDatasets,
  validateDatasetUploadFile,
} from './datasetUploadPolicy';

describe('validateDatasetUploadFile', () => {
  it('accepts csv files up to the shared max size', () => {
    const result = validateDatasetUploadFile({
      name: 'train.csv',
      type: 'text/csv',
      size: DATASET_UPLOAD_MAX_BYTES,
    });

    expect(result).toBeNull();
  });

  it('accepts csv extension even when the browser sends a generic mime type', () => {
    const result = validateDatasetUploadFile({
      name: 'train.csv',
      type: 'application/octet-stream',
      size: 1024,
    });

    expect(result).toBeNull();
  });

  it('rejects non-csv files', () => {
    const result = validateDatasetUploadFile({
      name: 'train.xlsx',
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      size: 1024,
    });

    expect(result).toBe('Only CSV files are supported.');
  });

  it('rejects files larger than the shared max size', () => {
    const result = validateDatasetUploadFile({
      name: 'train.csv',
      type: 'text/csv',
      size: DATASET_UPLOAD_MAX_BYTES + 1,
    });

    expect(result).toBe('File exceeds 500 MB limit.');
  });
});

describe('pickDemoDatasets', () => {
  it('keeps only explicitly flagged demo datasets and caps the list', () => {
    const result = pickDemoDatasets([
      { id: '1', name: 'Test Dataset - User Upload', isDemo: false },
      { id: '2', name: 'Customer Churn', isDemo: true },
      { id: '3', name: 'Fraud Detection', isDemo: true },
      { id: '4', name: 'NLP Sentiment', isDemo: true },
      { id: '5', name: 'Extra Demo', isDemo: true },
    ]);

    expect(result.map((dataset) => dataset.id)).toEqual(['2', '3', '4']);
  });
});
