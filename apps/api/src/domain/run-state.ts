/**
 * Run State Machine
 * Enforces valid state transitions per YAML specification
 *
 * Valid state diagram:
 * CREATED → QUEUED → RUNNING → COMPLETED
 *        ↘         ↘         ↘
 *         CANCELLED FAILED    (terminal)
 */

export enum RunStatus {
  CREATED = 'CREATED',
  QUEUED = 'QUEUED',
  RUNNING = 'RUNNING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
}

// Terminal states (no further transitions allowed)
const TERMINAL_STATES = new Set([RunStatus.COMPLETED, RunStatus.FAILED, RunStatus.CANCELLED]);

// Define valid transitions
const VALID_TRANSITIONS: Record<RunStatus, Set<RunStatus>> = {
  [RunStatus.CREATED]: new Set([RunStatus.QUEUED, RunStatus.CANCELLED]),
  [RunStatus.QUEUED]: new Set([RunStatus.RUNNING, RunStatus.CANCELLED, RunStatus.FAILED]),
  [RunStatus.RUNNING]: new Set([RunStatus.COMPLETED, RunStatus.FAILED, RunStatus.CANCELLED]),
  [RunStatus.COMPLETED]: new Set(),
  [RunStatus.FAILED]: new Set(),
  [RunStatus.CANCELLED]: new Set(),
};

/**
 * Check if a state transition is valid
 * @param from Current state
 * @param to Target state
 * @returns true if transition is allowed
 */
export function canTransition(from: RunStatus, to: RunStatus): boolean {
  // No same-state transitions
  if (from === to) {
    return false;
  }

  // Check if transition is in the valid set
  return VALID_TRANSITIONS[from]?.has(to) ?? false;
}

/**
 * Check if a state is a valid final state
 * @param status State to check
 * @returns true if the state is terminal
 */
export function isValidFinalState(status: RunStatus): boolean {
  return TERMINAL_STATES.has(status);
}

/**
 * Get all valid next states from current state
 * @param status Current state
 * @returns Array of valid next states
 */
export function getValidNextStates(status: RunStatus): RunStatus[] {
  return Array.from(VALID_TRANSITIONS[status] || []);
}

/**
 * Attempt a state transition with validation
 * @param from Current state
 * @param to Target state
 * @returns { success: true, newStatus: to } or { success: false, error: string }
 */
export function attemptTransition(
  from: RunStatus,
  to: RunStatus
): { success: true; newStatus: RunStatus } | { success: false; error: string } {
  if (!canTransition(from, to)) {
    const validStates = getValidNextStates(from);
    return {
      success: false,
      error: `Cannot transition from ${from} to ${to}. Valid next states: ${validStates.join(', ')}`,
    };
  }

  return {
    success: true,
    newStatus: to,
  };
}
