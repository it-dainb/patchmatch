import type { DAG } from '../contracts/dag.schema.js';
import type { Node } from '../contracts/node.schema.js';
import type { State } from '../contracts/fsm.schema.js';
import { canTransition } from './fsm.js';
import { createDAGVersion } from './dag.js';
import type { DAGStatus, TransitionResult, NodeSummary } from './types.js';

export class SchedulerState {
  private dag: DAG = { version: '', nodes: [], edges: [] };
  private mutex = false;

  setDAG(dag: DAG): void {
    this.dag = dag;
  }

  getDAG(): DAG {
    return this.dag;
  }

  private acquireLock(): boolean {
    if (this.mutex) {
      return false;
    }
    this.mutex = true;
    return true;
  }

  private releaseLock(): void {
    this.mutex = false;
  }

  claimNodeAtomic(_executorId: string): Node | null {
    if (!this.acquireLock()) {
      return null;
    }

    try {
      const hasPatchNodeActive = this.dag.nodes.some(
        n => n.type === 'patch' && (n.state === 'RUNNING' || n.state === 'CLAIMED')
      );

      const readyNodes = this.dag.nodes
        .filter(n => n.state === 'READY')
        .filter(n => {
          if (hasPatchNodeActive) {
            return n.type === 'analysis';
          }
          return true;
        })
        .sort((a, b) => a.nodeId.localeCompare(b.nodeId));

      if (readyNodes.length === 0) {
        return null;
      }

      const nodeToClaim = readyNodes[0];

      this.dag = {
        ...this.dag,
        nodes: this.dag.nodes.map(n =>
          n.nodeId === nodeToClaim.nodeId
            ? { ...n, state: 'CLAIMED' as State }
            : n
        )
      };

      return this.dag.nodes.find(n => n.nodeId === nodeToClaim.nodeId) || null;
    } finally {
      this.releaseLock();
    }
  }

  transitionNodeState(
    nodeId: string,
    fromState: State,
    toState: State,
    _trigger: string
  ): TransitionResult {
    const node = this.dag.nodes.find(n => n.nodeId === nodeId);

    if (!node) {
      return {
        ok: false,
        error: {
          code: 'NODE_NOT_FOUND',
          message: `Node '${nodeId}' not found`
        }
      };
    }

    if (node.state !== fromState) {
      return {
        ok: false,
        error: {
          code: 'STATE_MISMATCH',
          message: `Node '${nodeId}' is in state ${node.state}, expected ${fromState}`
        }
      };
    }

    if (!canTransition(fromState, toState)) {
      return {
        ok: false,
        error: {
          code: 'INVALID_TRANSITION',
          message: `Invalid transition from ${fromState} to ${toState}`
        }
      };
    }

    const updatedNode: Node = {
      ...node,
      state: toState
    };

    this.dag = {
      ...this.dag,
      nodes: this.dag.nodes.map(n =>
        n.nodeId === nodeId ? updatedNode : n
      )
    };

    return {
      ok: true,
      node: updatedNode
    };
  }
}

export function ClaimWork(executorId: string, state: SchedulerState): Node | null {
  return state.claimNodeAtomic(executorId);
}

export function TransitionState(
  nodeId: string,
  fromState: State,
  toState: State,
  trigger: string,
  state: SchedulerState
): TransitionResult {
  return state.transitionNodeState(nodeId, fromState, toState, trigger);
}

export function Replan(failedNodeId: string, _errorClass: string, dag: DAG): DAG {
  const failedNode = dag.nodes.find(n => n.nodeId === failedNodeId);
  
  if (!failedNode) {
    return dag;
  }

  const dependentNodeIds = new Set<string>();
  
  function collectDependents(nodeId: string) {
    for (const edge of dag.edges) {
      if (edge.from === nodeId) {
        if (!dependentNodeIds.has(edge.to)) {
          dependentNodeIds.add(edge.to);
          collectDependents(edge.to);
        }
      }
    }
  }
  
  collectDependents(failedNodeId);

  const newNodes = dag.nodes.map(node => {
    if (node.nodeId === failedNodeId) {
      return { ...node, state: 'ERROR' as State };
    }
    
    if (dependentNodeIds.has(node.nodeId)) {
      return { ...node, state: 'BLOCKED' as State };
    }
    
    return node;
  });

  return createDAGVersion(dag.version, newNodes, dag.edges);
}

export function GetDAGStatus(dag: DAG): DAGStatus {
  const summary = {
    ready: 0,
    running: 0,
    blocked: 0,
    completed: 0,
    error: 0
  };

  for (const node of dag.nodes) {
    switch (node.state) {
      case 'READY':
      case 'CLAIMED':
        summary.ready++;
        break;
      case 'RUNNING':
      case 'PENDING_REVIEW':
        summary.running++;
        break;
      case 'BLOCKED':
        summary.blocked++;
        break;
      case 'COMPLETED':
        summary.completed++;
        break;
      case 'ERROR':
        summary.error++;
        break;
    }
  }

  const nodes: NodeSummary[] = dag.nodes.map(node => ({
    nodeId: node.nodeId,
    type: node.type,
    state: node.state
  }));

  return {
    runId: `run-${Date.now()}`,
    dagVersion: dag.version,
    summary,
    nodes
  };
}
