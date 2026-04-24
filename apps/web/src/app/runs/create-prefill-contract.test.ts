import { readFileSync } from 'fs';
import { resolve } from 'path';
import { describe, expect, it } from 'vitest';

function fileContent(relativePath: string): string {
  return readFileSync(resolve(process.cwd(), relativePath), 'utf-8');
}

describe('create run dataset prefill contract', () => {
  it('consumes datasetId from search params and forwards it to RunForm', () => {
    const createPage = fileContent('src/app/runs/create/page.tsx');

    expect(createPage).toContain('useSearchParams');
    expect(createPage).toContain("searchParams?.get('datasetId')");
    expect(createPage).toContain('initialTrainDatasetId={initialTrainDatasetId}');
  });

  it('lets RunForm consume an initial train dataset id', () => {
    const runForm = fileContent('src/components/RunForm.tsx');

    expect(runForm).toContain('initialTrainDatasetId?: string');
    expect(runForm).toContain('normalizedInitialTrainDatasetId');
    expect(runForm).toContain("navigateToStep('configure')");
  });
});
