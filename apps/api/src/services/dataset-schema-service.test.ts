import { Readable } from 'stream';
import { describe, expect, it, vi } from 'vitest';
import { parseCsvHeaderLine, readCsvHeaderFromStorage } from './dataset-schema-service';

describe('dataset-schema-service', () => {
  it('parses quoted commas in CSV headers', () => {
    expect(parseCsvHeaderLine('target,"feature,with,comma",score')).toEqual([
      'target',
      'feature,with,comma',
      'score',
    ]);
  });

  it('reads the CSV header from storage', async () => {
    const storage = {
      getStream: vi.fn().mockResolvedValue(
        Readable.from(['target,feature_a,feature_b\n1,2,3\n'])
      ),
    };

    await expect(readCsvHeaderFromStorage(storage as any, 'datasets/test.csv')).resolves.toEqual([
      'target',
      'feature_a',
      'feature_b',
    ]);
  });
});
