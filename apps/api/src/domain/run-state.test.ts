/**
 * Unit tests: Run State Machine
 * Tests YAML requirement: run_creation_state_transitions
 *
 * Valid transitions:
 * CREATED → QUEUED → RUNNING → COMPLETED
 *                 ↘ FAILED
 *         ↘ CANCELLED
 * RUNNING ↘ FAILED
 *         ↘ CANCELLED
 */

import { describe, it, expect } from 'vitest';
import { RunStatus, canTransition, isValidFinalState } from './run-state';

describe('Run State Machine', () => {
  describe('canTransition', () => {
    // CREATED state
    it('allows CREATED → QUEUED', () => {
      expect(canTransition(RunStatus.CREATED, RunStatus.QUEUED)).toBe(true);
    });

    it('allows CREATED → CANCELLED', () => {
      expect(canTransition(RunStatus.CREATED, RunStatus.CANCELLED)).toBe(true);
    });

    it('rejects CREATED → RUNNING (must go through QUEUED)', () => {
      expect(canTransition(RunStatus.CREATED, RunStatus.RUNNING)).toBe(false);
    });

    it('rejects CREATED → COMPLETED', () => {
      expect(canTransition(RunStatus.CREATED, RunStatus.COMPLETED)).toBe(false);
    });

    it('rejects CREATED → FAILED', () => {
      expect(canTransition(RunStatus.CREATED, RunStatus.FAILED)).toBe(false);
    });

    // QUEUED state
    it('allows QUEUED → RUNNING', () => {
      expect(canTransition(RunStatus.QUEUED, RunStatus.RUNNING)).toBe(true);
    });

    it('allows QUEUED → CANCELLED', () => {
      expect(canTransition(RunStatus.QUEUED, RunStatus.CANCELLED)).toBe(true);
    });

    it('allows QUEUED → FAILED (for stale jobs)', () => {
      expect(canTransition(RunStatus.QUEUED, RunStatus.FAILED)).toBe(true);
    });

    it('rejects QUEUED → CREATED', () => {
      expect(canTransition(RunStatus.QUEUED, RunStatus.CREATED)).toBe(false);
    });

    it('rejects QUEUED → COMPLETED (must go through RUNNING)', () => {
      expect(canTransition(RunStatus.QUEUED, RunStatus.COMPLETED)).toBe(false);
    });

    // RUNNING state
    it('allows RUNNING → COMPLETED', () => {
      expect(canTransition(RunStatus.RUNNING, RunStatus.COMPLETED)).toBe(true);
    });

    it('allows RUNNING → FAILED', () => {
      expect(canTransition(RunStatus.RUNNING, RunStatus.FAILED)).toBe(true);
    });

    it('allows RUNNING → CANCELLED', () => {
      expect(canTransition(RunStatus.RUNNING, RunStatus.CANCELLED)).toBe(true);
    });

    it('rejects RUNNING → QUEUED (backward transition)', () => {
      expect(canTransition(RunStatus.RUNNING, RunStatus.QUEUED)).toBe(false);
    });

    // Terminal states
    it('rejects transitions from COMPLETED', () => {
      const completedTransitions = [
        RunStatus.CREATED,
        RunStatus.QUEUED,
        RunStatus.RUNNING,
        RunStatus.FAILED,
        RunStatus.CANCELLED,
      ];

      completedTransitions.forEach((target) => {
        expect(canTransition(RunStatus.COMPLETED, target)).toBe(false);
      });
    });

    it('rejects transitions from FAILED', () => {
      const failedTransitions = [
        RunStatus.CREATED,
        RunStatus.QUEUED,
        RunStatus.RUNNING,
        RunStatus.COMPLETED,
        RunStatus.CANCELLED,
      ];

      failedTransitions.forEach((target) => {
        expect(canTransition(RunStatus.FAILED, target)).toBe(false);
      });
    });

    it('rejects transitions from CANCELLED', () => {
      const cancelledTransitions = [
        RunStatus.CREATED,
        RunStatus.QUEUED,
        RunStatus.RUNNING,
        RunStatus.COMPLETED,
        RunStatus.FAILED,
      ];

      cancelledTransitions.forEach((target) => {
        expect(canTransition(RunStatus.CANCELLED, target)).toBe(false);
      });
    });

    it('rejects same-state transitions', () => {
      const allStates = [
        RunStatus.CREATED,
        RunStatus.QUEUED,
        RunStatus.RUNNING,
        RunStatus.COMPLETED,
        RunStatus.FAILED,
        RunStatus.CANCELLED,
      ];

      allStates.forEach((status) => {
        expect(canTransition(status, status)).toBe(false);
      });
    });
  });

  describe('isValidFinalState', () => {
    it('recognizes COMPLETED as valid final state', () => {
      expect(isValidFinalState(RunStatus.COMPLETED)).toBe(true);
    });

    it('recognizes FAILED as valid final state', () => {
      expect(isValidFinalState(RunStatus.FAILED)).toBe(true);
    });

    it('recognizes CANCELLED as valid final state', () => {
      expect(isValidFinalState(RunStatus.CANCELLED)).toBe(true);
    });

    it('rejects CREATED as final state', () => {
      expect(isValidFinalState(RunStatus.CREATED)).toBe(false);
    });

    it('rejects QUEUED as final state', () => {
      expect(isValidFinalState(RunStatus.QUEUED)).toBe(false);
    });

    it('rejects RUNNING as final state', () => {
      expect(isValidFinalState(RunStatus.RUNNING)).toBe(false);
    });
  });
});
