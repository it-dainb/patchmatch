import { z } from 'zod';

export const StateSchema = z.enum([
  'BLOCKED',
  'READY',
  'CLAIMED',
  'RUNNING',
  'PENDING_REVIEW',
  'COMPLETED',
  'ERROR'
]);

export type State = z.infer<typeof StateSchema>;

// FSM State Transitions per ARCHITECTURE.md §3.2
// BLOCKED → READY: when all dependencies COMPLETED
// READY → CLAIMED: atomic claim by executor
// READY → BLOCKED: on dependency failure
// CLAIMED → RUNNING: orchestrator assigns agent
// CLAIMED → READY: on release (timeout or abort)
// RUNNING → PENDING_REVIEW: agent signals completion
// RUNNING → COMPLETED: direct completion (no review needed)
// RUNNING → ERROR: failure during execution
// PENDING_REVIEW → COMPLETED: verification passes
// PENDING_REVIEW → ERROR: verification fails
// ERROR → BLOCKED: on replan (creates new DAG version)
export const stateTransitions: Record<State, State[]> = {
  BLOCKED: ['READY'],
  READY: ['CLAIMED', 'BLOCKED'],
  CLAIMED: ['RUNNING', 'READY'],
  RUNNING: ['PENDING_REVIEW', 'COMPLETED', 'ERROR'],
  PENDING_REVIEW: ['COMPLETED', 'ERROR'],
  COMPLETED: [],
  ERROR: ['BLOCKED']
};

export function isValidTransition(from: State, to: State): boolean {
  return stateTransitions[from].includes(to);
}
