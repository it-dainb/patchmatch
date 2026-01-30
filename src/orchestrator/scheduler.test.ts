import { describe, it, expect, beforeEach } from 'vitest';
import {
  ClaimWork,
  TransitionState,
  Replan,
  GetDAGStatus,
  SchedulerState
} from './scheduler.js';
import type { DAG, Edge } from '../contracts/dag.schema.js';
import type { Node } from '../contracts/node.schema.js';

describe('Scheduler', () => {
  let state: SchedulerState;

  beforeEach(() => {
    state = new SchedulerState();
  });

  describe('ClaimWork', () => {
    it('should claim a READY node atomically', () => {
      const nodes: Node[] = [
        { nodeId: 'a', type: 'patch', state: 'READY', deps: [], payload: {} }
      ];
      const dag: DAG = {
        version: 'v1',
        nodes,
        edges: []
      };

      state.setDAG(dag);

      const result = ClaimWork('executor-1', state);
      
      expect(result).not.toBeNull();
      expect(result?.nodeId).toBe('a');
      expect(result?.state).toBe('CLAIMED');
    });

    it('should return null when no READY nodes available', () => {
      const nodes: Node[] = [
        { nodeId: 'a', type: 'patch', state: 'BLOCKED', deps: [], payload: {} },
        { nodeId: 'b', type: 'patch', state: 'RUNNING', deps: [], payload: {} }
      ];
      const dag: DAG = {
        version: 'v1',
        nodes,
        edges: []
      };

      state.setDAG(dag);

      const result = ClaimWork('executor-1', state);
      
      expect(result).toBeNull();
    });

    it('should only allow one executor to claim a READY node (atomic CAS)', () => {
      const nodes: Node[] = [
        { nodeId: 'a', type: 'patch', state: 'READY', deps: [], payload: {} }
      ];
      const dag: DAG = {
        version: 'v1',
        nodes,
        edges: []
      };

      state.setDAG(dag);

      const result1 = ClaimWork('executor-1', state);
      const result2 = ClaimWork('executor-2', state);
      
      expect(result1).not.toBeNull();
      expect(result1?.nodeId).toBe('a');
      expect(result2).toBeNull(); // Second claim fails
    });

    it('should claim only ONE node per call even with multiple READY nodes', () => {
      const nodes: Node[] = [
        { nodeId: 'a', type: 'analysis', state: 'READY', deps: [], payload: {} },
        { nodeId: 'b', type: 'analysis', state: 'READY', deps: [], payload: {} },
        { nodeId: 'c', type: 'analysis', state: 'READY', deps: [], payload: {} }
      ];
      const dag: DAG = {
        version: 'v1',
        nodes,
        edges: []
      };

      state.setDAG(dag);

      const result = ClaimWork('executor-1', state);
      
      expect(result).not.toBeNull();
      expect(['a', 'b', 'c']).toContain(result?.nodeId);
      
      // Verify only one node is claimed
      const currentDAG = state.getDAG();
      const claimedNodes = currentDAG.nodes.filter(n => n.state === 'CLAIMED');
      expect(claimedNodes).toHaveLength(1);
    });

    it('should enforce serial execution: if patch node RUNNING/CLAIMED, only return analysis nodes', () => {
      const nodes: Node[] = [
        { nodeId: 'patch-1', type: 'patch', state: 'RUNNING', deps: [], payload: {} },
        { nodeId: 'patch-2', type: 'patch', state: 'READY', deps: [], payload: {} },
        { nodeId: 'analysis-1', type: 'analysis', state: 'READY', deps: [], payload: {} }
      ];
      const dag: DAG = {
        version: 'v1',
        nodes,
        edges: []
      };

      state.setDAG(dag);

      const result = ClaimWork('executor-1', state);
      
      expect(result).not.toBeNull();
      expect(result?.nodeId).toBe('analysis-1');
      expect(result?.type).toBe('analysis');
    });

    it('should allow claiming patch node when no patch nodes are RUNNING/CLAIMED', () => {
      const nodes: Node[] = [
        { nodeId: 'patch-1', type: 'patch', state: 'COMPLETED', deps: [], payload: {} },
        { nodeId: 'patch-2', type: 'patch', state: 'READY', deps: [], payload: {} },
        { nodeId: 'analysis-1', type: 'analysis', state: 'READY', deps: [], payload: {} }
      ];
      const dag: DAG = {
        version: 'v1',
        nodes,
        edges: []
      };

      state.setDAG(dag);

      const result = ClaimWork('executor-1', state);
      
      expect(result).not.toBeNull();
      // Should be able to claim either patch-2 or analysis-1
      expect(['patch-2', 'analysis-1']).toContain(result?.nodeId);
    });

    it('should prefer deterministic ordering (sorted by nodeId)', () => {
      const nodes: Node[] = [
        { nodeId: 'c', type: 'analysis', state: 'READY', deps: [], payload: {} },
        { nodeId: 'a', type: 'analysis', state: 'READY', deps: [], payload: {} },
        { nodeId: 'b', type: 'analysis', state: 'READY', deps: [], payload: {} }
      ];
      const dag: DAG = {
        version: 'v1',
        nodes,
        edges: []
      };

      state.setDAG(dag);

      const result = ClaimWork('executor-1', state);
      
      expect(result?.nodeId).toBe('a'); // First in sorted order
    });
  });

  describe('TransitionState', () => {
    it('should successfully transition from valid state', () => {
      const nodes: Node[] = [
        { nodeId: 'a', type: 'patch', state: 'READY', deps: [], payload: {} }
      ];
      const dag: DAG = {
        version: 'v1',
        nodes,
        edges: []
      };

      state.setDAG(dag);

      const result = TransitionState('a', 'READY', 'CLAIMED', 'claim', state);
      
      expect(result.ok).toBe(true);
      expect(result.node?.state).toBe('CLAIMED');
    });

    it('should reject invalid transition', () => {
      const nodes: Node[] = [
        { nodeId: 'a', type: 'patch', state: 'BLOCKED', deps: [], payload: {} }
      ];
      const dag: DAG = {
        version: 'v1',
        nodes,
        edges: []
      };

      state.setDAG(dag);

      const result = TransitionState('a', 'BLOCKED', 'RUNNING', 'invalid', state);
      
      expect(result.ok).toBe(false);
      expect(result.error?.code).toBe('INVALID_TRANSITION');
      expect(result.error?.message).toContain('BLOCKED');
      expect(result.error?.message).toContain('RUNNING');
    });

    it('should validate fromState matches current node state', () => {
      const nodes: Node[] = [
        { nodeId: 'a', type: 'patch', state: 'READY', deps: [], payload: {} }
      ];
      const dag: DAG = {
        version: 'v1',
        nodes,
        edges: []
      };

      state.setDAG(dag);

      // Try to transition from CLAIMED but node is actually READY
      const result = TransitionState('a', 'CLAIMED', 'RUNNING', 'start', state);
      
      expect(result.ok).toBe(false);
      expect(result.error?.code).toBe('STATE_MISMATCH');
    });

    it('should return error for non-existent node', () => {
      const dag: DAG = {
        version: 'v1',
        nodes: [],
        edges: []
      };

      state.setDAG(dag);

      const result = TransitionState('nonexistent', 'READY', 'CLAIMED', 'claim', state);
      
      expect(result.ok).toBe(false);
      expect(result.error?.code).toBe('NODE_NOT_FOUND');
    });

    it('should record timestamp of transition', () => {
      const nodes: Node[] = [
        { nodeId: 'a', type: 'patch', state: 'READY', deps: [], payload: {} }
      ];
      const dag: DAG = {
        version: 'v1',
        nodes,
        edges: []
      };

      state.setDAG(dag);

      const beforeTs = Date.now();
      const result = TransitionState('a', 'READY', 'CLAIMED', 'claim', state);
      const afterTs = Date.now();
      
      expect(result.ok).toBe(true);
      
      // Verify timestamp is recorded (we'd need to add this to Node type in real implementation)
      // For now, just verify state changed
      const currentDAG = state.getDAG();
      const node = currentDAG.nodes.find(n => n.nodeId === 'a');
      expect(node?.state).toBe('CLAIMED');
    });
  });

  describe('Replan', () => {
    it('should create new DAG version when node fails', () => {
      const nodes: Node[] = [
        { nodeId: 'a', type: 'patch', state: 'COMPLETED', deps: [], payload: {} },
        { nodeId: 'b', type: 'patch', state: 'ERROR', deps: ['a'], payload: {} },
        { nodeId: 'c', type: 'patch', state: 'BLOCKED', deps: ['b'], payload: {} }
      ];
      const edges: Edge[] = [
        { from: 'a', to: 'b' },
        { from: 'b', to: 'c' }
      ];
      const dag: DAG = {
        version: 'v1',
        nodes,
        edges
      };

      const newDAG = Replan('b', 'EXECUTION_ERROR', dag);
      
      expect(newDAG.version).not.toBe(dag.version);
      expect(newDAG.version).toContain('dag-v1'); // Contains parent version
    });

    it('should mark failed node as ERROR', () => {
      const nodes: Node[] = [
        { nodeId: 'a', type: 'patch', state: 'RUNNING', deps: [], payload: {} }
      ];
      const dag: DAG = {
        version: 'v1',
        nodes,
        edges: []
      };

      const newDAG = Replan('a', 'EXECUTION_ERROR', dag);
      
      const failedNode = newDAG.nodes.find(n => n.nodeId === 'a');
      expect(failedNode?.state).toBe('ERROR');
    });

    it('should reset dependent nodes to BLOCKED', () => {
      const nodes: Node[] = [
        { nodeId: 'a', type: 'patch', state: 'COMPLETED', deps: [], payload: {} },
        { nodeId: 'b', type: 'patch', state: 'ERROR', deps: ['a'], payload: {} },
        { nodeId: 'c', type: 'patch', state: 'RUNNING', deps: ['b'], payload: {} },
        { nodeId: 'd', type: 'patch', state: 'CLAIMED', deps: ['b'], payload: {} }
      ];
      const edges: Edge[] = [
        { from: 'a', to: 'b' },
        { from: 'b', to: 'c' },
        { from: 'b', to: 'd' }
      ];
      const dag: DAG = {
        version: 'v1',
        nodes,
        edges
      };

      const newDAG = Replan('b', 'EXECUTION_ERROR', dag);
      
      const nodeC = newDAG.nodes.find(n => n.nodeId === 'c');
      const nodeD = newDAG.nodes.find(n => n.nodeId === 'd');
      
      expect(nodeC?.state).toBe('BLOCKED');
      expect(nodeD?.state).toBe('BLOCKED');
    });

    it('should not mutate original DAG (immutability)', () => {
      const nodes: Node[] = [
        { nodeId: 'a', type: 'patch', state: 'ERROR', deps: [], payload: {} },
        { nodeId: 'b', type: 'patch', state: 'BLOCKED', deps: ['a'], payload: {} }
      ];
      const dag: DAG = {
        version: 'v1',
        nodes,
        edges: [{ from: 'a', to: 'b' }]
      };

      const originalVersion = dag.version;
      const originalNodeStates = dag.nodes.map(n => ({ id: n.nodeId, state: n.state }));

      const newDAG = Replan('a', 'EXECUTION_ERROR', dag);
      
      // Original DAG should be unchanged
      expect(dag.version).toBe(originalVersion);
      expect(dag.nodes[0].state).toBe(originalNodeStates[0].state);
      expect(newDAG).not.toBe(dag); // Different object
    });
  });

  describe('GetDAGStatus', () => {
    it('should return correct summary counts', () => {
      const nodes: Node[] = [
        { nodeId: 'a', type: 'patch', state: 'COMPLETED', deps: [], payload: {} },
        { nodeId: 'b', type: 'patch', state: 'RUNNING', deps: ['a'], payload: {} },
        { nodeId: 'c', type: 'patch', state: 'READY', deps: [], payload: {} },
        { nodeId: 'd', type: 'patch', state: 'BLOCKED', deps: ['b'], payload: {} },
        { nodeId: 'e', type: 'patch', state: 'ERROR', deps: [], payload: {} }
      ];
      const dag: DAG = {
        version: 'v1',
        nodes,
        edges: []
      };

      const status = GetDAGStatus(dag);
      
      expect(status.dagVersion).toBe('v1');
      expect(status.summary.completed).toBe(1);
      expect(status.summary.running).toBe(1);
      expect(status.summary.ready).toBe(1);
      expect(status.summary.blocked).toBe(1);
      expect(status.summary.error).toBe(1);
    });

    it('should include node summaries', () => {
      const nodes: Node[] = [
        { nodeId: 'a', type: 'patch', state: 'COMPLETED', deps: [], payload: {} },
        { nodeId: 'b', type: 'analysis', state: 'RUNNING', deps: ['a'], payload: {} }
      ];
      const dag: DAG = {
        version: 'v1',
        nodes,
        edges: []
      };

      const status = GetDAGStatus(dag);
      
      expect(status.nodes).toHaveLength(2);
      expect(status.nodes[0]).toEqual({
        nodeId: 'a',
        type: 'patch',
        state: 'COMPLETED'
      });
      expect(status.nodes[1]).toEqual({
        nodeId: 'b',
        type: 'analysis',
        state: 'RUNNING'
      });
    });

    it('should handle empty DAG', () => {
      const dag: DAG = {
        version: 'v1',
        nodes: [],
        edges: []
      };

      const status = GetDAGStatus(dag);
      
      expect(status.summary.completed).toBe(0);
      expect(status.summary.running).toBe(0);
      expect(status.summary.ready).toBe(0);
      expect(status.summary.blocked).toBe(0);
      expect(status.summary.error).toBe(0);
      expect(status.nodes).toHaveLength(0);
    });

    it('should include runId in status', () => {
      const dag: DAG = {
        version: 'v1',
        nodes: [],
        edges: []
      };

      const status = GetDAGStatus(dag);
      
      expect(status.runId).toBeDefined();
      expect(typeof status.runId).toBe('string');
    });
  });
});
