import { describe, expect, it } from 'vitest';
import { getPhaseLabel } from './phaseLabels';

describe('getPhaseLabel', () => {
  it('describes Phase 2 counts as passed Phase 2, not confirmed', () => {
    expect(getPhaseLabel('PHASE2_CONFIRMATION', 7)).toBe(
      'Deep selection - 7 top candidates passed Phase 2'
    );
  });
});
