/**
 * Unit tests for the four ARAMIS data-source parsers added in the
 * "Données ARAMIS complètes" lot:
 *   - parseKaggleScore      (kaggle_score.txt)
 *   - parsePhase2Results    (phase2_results.csv)
 *   - parseFailedCandidates (log/failed_candidates.txt)
 *   - parseExclusions       (log/aramis_exclusions.txt)
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, writeFile, rm, mkdir } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import {
  parseKaggleScore,
  parsePhase2Results,
  parseFailedCandidates,
  parseExclusions,
} from './output-parser';

let tmpRoot: string;

beforeEach(async () => {
  tmpRoot = await mkdtemp(join(tmpdir(), 'aramis-datasrc-'));
  await mkdir(join(tmpRoot, 'log'));
});

afterEach(async () => {
  await rm(tmpRoot, { recursive: true, force: true });
});

describe('parseKaggleScore', () => {
  it('extracts public_score as a number', async () => {
    await writeFile(
      join(tmpRoot, 'kaggle_score.txt'),
      '# produced by ARAMIS\npublic_score = 0.89978\nfile=submission.csv\n',
      'utf-8'
    );
    expect(await parseKaggleScore(tmpRoot)).toBe(0.89978);
  });

  it('returns null when file is missing', async () => {
    expect(await parseKaggleScore(tmpRoot)).toBeNull();
  });

  it('returns null when public_score is malformed', async () => {
    await writeFile(join(tmpRoot, 'kaggle_score.txt'), 'public_score = NaN-ish\n', 'utf-8');
    expect(await parseKaggleScore(tmpRoot)).toBeNull();
  });
});

describe('parsePhase2Results', () => {
  it('counts PASSED_P2 and REJECTED decisions', async () => {
    const csv = [
      'candidate_id,scenario,metric_name,delta,p_value,decision,model_name_p1',
      'c1,ADD,auc,0.01,0.001,PASSED_P2,xgb',
      'c2,ADD,auc,0.005,0.2,REJECTED,xgb',
      'c3,ADD,auc,0.008,0.03,PASSED_P2,lgbm',
      'c4,ADD,auc,0.002,0.5,REJECTED,lgbm',
    ].join('\n');
    await writeFile(join(tmpRoot, 'phase2_results.csv'), csv, 'utf-8');

    const result = await parsePhase2Results(tmpRoot);
    expect(result).toEqual({ confirmed: 2, rejected: 2 });
  });

  it('keeps legacy CONFIRMED decisions compatible for old artefacts', async () => {
    const csv = [
      'candidate_id,scenario,metric_name,delta,p_value,decision,model_name_p1',
      'c1,ADD,auc,0.01,0.001,CONFIRMED,xgb',
      'c2,ADD,auc,0.005,0.2,REJECTED,xgb',
    ].join('\n');
    await writeFile(join(tmpRoot, 'phase2_results.csv'), csv, 'utf-8');

    const result = await parsePhase2Results(tmpRoot);
    expect(result).toEqual({ confirmed: 1, rejected: 1 });
  });

  it('returns null when file is missing', async () => {
    expect(await parsePhase2Results(tmpRoot)).toBeNull();
  });
});

describe('parseFailedCandidates', () => {
  it('groups failures by reason', async () => {
    const content = [
      'candidate_id=c1|phase=P3|reason=PHASE3_NO_GAIN|detail=delta_cv=-0.001',
      'candidate_id=c2|phase=P2|reason=STAT_TEST_FAILED|detail=p=0.5',
      'candidate_id=c3|phase=P3|reason=PHASE3_NO_GAIN|detail=delta_cv=-0.002',
    ].join('\n');
    await writeFile(join(tmpRoot, 'log', 'failed_candidates.txt'), content, 'utf-8');

    const { count, byReason } = await parseFailedCandidates(tmpRoot);
    expect(count).toBe(3);
    expect(byReason).toEqual({ PHASE3_NO_GAIN: 2, STAT_TEST_FAILED: 1 });
  });

  it('returns zeroes when file is missing', async () => {
    const r = await parseFailedCandidates(tmpRoot);
    expect(r.count).toBe(0);
    expect(r.byReason).toEqual({});
  });
});

describe('parseExclusions', () => {
  it('groups exclusions by criteria column', async () => {
    const csv = [
      'candidate_id,candidate_expr,discarded_between,phase_source,phase_target,criteria,detailed_reason',
      'c1,x*y,P1,P2,P2,LOW_VARIANCE,var=1e-9',
      'c2,a+b,P1,P2,P2,CORRELATED,rho=0.99',
      'c3,z,P1,P2,P2,LOW_VARIANCE,var=0',
    ].join('\n');
    await writeFile(join(tmpRoot, 'log', 'aramis_exclusions.txt'), csv, 'utf-8');

    const { count, byReason } = await parseExclusions(tmpRoot);
    expect(count).toBe(3);
    expect(byReason).toEqual({ LOW_VARIANCE: 2, CORRELATED: 1 });
  });

  it('returns zeroes when file is missing', async () => {
    const r = await parseExclusions(tmpRoot);
    expect(r.count).toBe(0);
    expect(r.byReason).toEqual({});
  });
});
