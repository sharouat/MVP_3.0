/**
 * Unit tests for parsePhase1Top20 — extracts ranked feature importance from
 * ARAMIS phase1_top20.txt (the screening winners).
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, writeFile, rm, mkdir } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import { parsePhase1Top20 } from './output-parser';

let tmpRoot: string;

beforeEach(async () => {
  tmpRoot = await mkdtemp(join(tmpdir(), 'aramis-phase1-'));
  await mkdir(join(tmpRoot, 'log'));
});

afterEach(async () => {
  await rm(tmpRoot, { recursive: true, force: true });
});

describe('parsePhase1Top20', () => {
  it('extracts ranked features in order', async () => {
    const content = [
      'rank=1|candidate_id=product(internetservice_oh_fiber_optic,tenure)|scenario=ADD|delta_cv=9.053564973580838e-2|model_name=lasso_classifier',
      'rank=2|candidate_id=product(contract_oh_month_to_month,tenure)|scenario=ADD|delta_cv=4.757379935373423e-2|model_name=logistic_regression',
      'rank=3|candidate_id=target_mean(dependents)|scenario=ADD|delta_cv=2.990410574132935e-2|model_name=decision_tree_classifier',
    ].join('\n');
    await writeFile(join(tmpRoot, 'log', 'phase1_top20.txt'), content, 'utf-8');

    const features = await parsePhase1Top20(tmpRoot);

    expect(features).toHaveLength(3);
    expect(features[0]).toEqual({
      rank: 1,
      name: 'product(internetservice_oh_fiber_optic,tenure)',
      scenario: 'ADD',
      delta_cv: 0.09053564973580838,
      model: 'lasso_classifier',
    });
    expect(features[1].rank).toBe(2);
    expect(features[2].model).toBe('decision_tree_classifier');
  });

  it('returns [] when phase1_top20.txt is missing', async () => {
    const features = await parsePhase1Top20(tmpRoot);
    expect(features).toEqual([]);
  });

  it('sorts by rank ascending even if file is out of order', async () => {
    const content = [
      'rank=3|candidate_id=feat_c|scenario=ADD|delta_cv=0.01|model_name=m',
      'rank=1|candidate_id=feat_a|scenario=ADD|delta_cv=0.05|model_name=m',
      'rank=2|candidate_id=feat_b|scenario=ADD|delta_cv=0.03|model_name=m',
    ].join('\n');
    await writeFile(join(tmpRoot, 'log', 'phase1_top20.txt'), content, 'utf-8');

    const features = await parsePhase1Top20(tmpRoot);
    expect(features.map((f) => f.rank)).toEqual([1, 2, 3]);
    expect(features.map((f) => f.name)).toEqual(['feat_a', 'feat_b', 'feat_c']);
  });

  it('skips malformed lines silently', async () => {
    const content = [
      'rank=1|candidate_id=good|scenario=ADD|delta_cv=0.1|model_name=m',
      'malformed line with no fields',
      '',
      'rank=2|missing_delta=true',  // no delta_cv → skip
      'rank=3|candidate_id=also_good|scenario=ADD|delta_cv=0.05|model_name=m',
    ].join('\n');
    await writeFile(join(tmpRoot, 'log', 'phase1_top20.txt'), content, 'utf-8');

    const features = await parsePhase1Top20(tmpRoot);
    expect(features.map((f) => f.name)).toEqual(['good', 'also_good']);
  });

  it('rejects NaN delta_cv values', async () => {
    const content = [
      'rank=1|candidate_id=bad|scenario=ADD|delta_cv=NaN|model_name=m',
      'rank=2|candidate_id=ok|scenario=ADD|delta_cv=0.5|model_name=m',
    ].join('\n');
    await writeFile(join(tmpRoot, 'log', 'phase1_top20.txt'), content, 'utf-8');

    const features = await parsePhase1Top20(tmpRoot);
    expect(features).toHaveLength(1);
    expect(features[0].name).toBe('ok');
  });

  it('handles negative delta_cv (degraded features)', async () => {
    const content = 'rank=1|candidate_id=harmful|scenario=ADD|delta_cv=-1.5e-3|model_name=m';
    await writeFile(join(tmpRoot, 'log', 'phase1_top20.txt'), content, 'utf-8');

    const features = await parsePhase1Top20(tmpRoot);
    expect(features[0].delta_cv).toBe(-0.0015);
  });
});
