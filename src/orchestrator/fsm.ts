import type { Node } from '../contracts/node.schema.js';
import type { State } from '../contracts/fsm.schema.js';
import { isValidTransition } from '../contracts/fsm.schema.js';

export type TransitionResult = {
  ok: boolean;
  node?: Node;
  error?: {
    code: string;
    message: string;
  };
};

export function canTransition(fromState: State, toState: State): boolean {
  return isValidTransition(fromState, toState);
}

export function transitionState(node: Node, toState: State): TransitionResult {
  if (!canTransition(node.state, toState)) {
    return {
      ok: false,
      error: {
        code: 'INVALID_TRANSITION',
        message: `Invalid transition from ${node.state} to ${toState}`
      }
    };
  }

  const newNode: Node = {
    ...node,
    state: toState
  };

  return {
    ok: true,
    node: newNode
  };
}
