import type { Node } from '../contracts/node.schema.js';
import type { State } from '../contracts/fsm.schema.js';

export type NodeSummary = {
  nodeId: string;
  type: 'patch' | 'analysis';
  state: State;
};

export type DAGStatus = {
  runId: string;
  dagVersion: string;
  summary: {
    ready: number;
    running: number;
    blocked: number;
    completed: number;
    error: number;
  };
  nodes: NodeSummary[];
};

export type TransitionResult = {
  ok: boolean;
  node?: Node;
  error?: {
    code: string;
    message: string;
  };
};

export type ClaimResult = {
  claimed: boolean;
  node?: Node;
  error?: {
    code: string;
    message: string;
  };
};
