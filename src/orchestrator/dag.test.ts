import { describe, it, expect } from 'vitest';
import {
  topologicalSort,
  validateDAG,
  createDAGVersion,
  getReadyNodes,
  type ValidationResult
} from './dag.js';
import type { DAG, Edge } from '../contracts/dag.schema.js';
import type { Node } from '../contracts/node.schema.js';

describe('DAG Operations', () => {
  describe('topologicalSort', () => {
    it('should produce deterministic ordering across multiple runs', () => {
      const nodes: Node[] = [
        { nodeId: 'c', type: 'patch', state: 'BLOCKED', deps: ['a', 'b'], payload: {} },
        { nodeId: 'a', type: 'patch', state: 'BLOCKED', deps: [], payload: {} },
        { nodeId: 'b', type: 'patch', state: 'BLOCKED', deps: ['a'], payload: {} },
        { nodeId: 'd', type: 'patch', state: 'BLOCKED', deps: [], payload: {} }
      ];

      const edges: Edge[] = [
        { from: 'a', to: 'b' },
        { from: 'a', to: 'c' },
        { from: 'b', to: 'c' }
      ];

      const dag: DAG = {
        version: 'test-v1',
        nodes,
        edges
      };

      // Run sort 5 times and ensure identical results
      const results = Array.from({ length: 5 }, () => topologicalSort(dag));
      
      for (let i = 1; i < results.length; i++) {
        expect(results[i]).toEqual(results[0]);
      }

      // Verify correct ordering (roots should be sorted: 'a' before 'd')
      const sorted = results[0];
      const indexA = sorted.findIndex(n => n.nodeId === 'a');
      const indexD = sorted.findIndex(n => n.nodeId === 'd');
      const indexB = sorted.findIndex(n => n.nodeId === 'b');
      const indexC = sorted.findIndex(n => n.nodeId === 'c');

      expect(indexA).toBeLessThan(indexD); // 'a' comes before 'd' (sorted roots)
      expect(indexA).toBeLessThan(indexB); // 'a' before 'b' (dependency)
      expect(indexB).toBeLessThan(indexC); // 'b' before 'c' (dependency)
      expect(indexA).toBeLessThan(indexC); // 'a' before 'c' (dependency)
    });

    it('should handle single node DAG', () => {
      const dag: DAG = {
        version: 'single',
        nodes: [{ nodeId: 'only', type: 'patch', state: 'BLOCKED', deps: [], payload: {} }],
        edges: []
      };

      const sorted = topologicalSort(dag);
      expect(sorted).toHaveLength(1);
      expect(sorted[0].nodeId).toBe('only');
    });

    it('should handle empty DAG', () => {
      const dag: DAG = {
        version: 'empty',
        nodes: [],
        edges: []
      };

      const sorted = topologicalSort(dag);
      expect(sorted).toHaveLength(0);
    });
  });

  describe('validateDAG', () => {
    it('should pass validation for valid DAG', () => {
      const dag: DAG = {
        version: 'valid',
        nodes: [
          { nodeId: 'a', type: 'patch', state: 'BLOCKED', deps: [], payload: {} },
          { nodeId: 'b', type: 'patch', state: 'BLOCKED', deps: ['a'], payload: {} }
        ],
        edges: [{ from: 'a', to: 'b' }]
      };

      const result = validateDAG(dag);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should detect cycles with error code CYCLE_DETECTED', () => {
      const dag: DAG = {
        version: 'cyclic',
        nodes: [
          { nodeId: 'a', type: 'patch', state: 'BLOCKED', deps: ['b'], payload: {} },
          { nodeId: 'b', type: 'patch', state: 'BLOCKED', deps: ['c'], payload: {} },
          { nodeId: 'c', type: 'patch', state: 'BLOCKED', deps: ['a'], payload: {} }
        ],
        edges: [
          { from: 'b', to: 'a' },
          { from: 'c', to: 'b' },
          { from: 'a', to: 'c' }
        ]
      };

      const result = validateDAG(dag);
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      
      const cycleError = result.errors.find(e => e.code === 'CYCLE_DETECTED');
      expect(cycleError).toBeDefined();
      expect(cycleError?.message).toContain('cycle');
    });

    it('should detect missing dependency IDs with error code MISSING_DEP', () => {
      const dag: DAG = {
        version: 'missing-dep',
        nodes: [
          { nodeId: 'a', type: 'patch', state: 'BLOCKED', deps: [], payload: {} },
          { nodeId: 'b', type: 'patch', state: 'BLOCKED', deps: ['a', 'nonexistent'], payload: {} }
        ],
        edges: [{ from: 'a', to: 'b' }]
      };

      const result = validateDAG(dag);
      expect(result.valid).toBe(false);
      
      const missingDepError = result.errors.find(e => e.code === 'MISSING_DEP');
      expect(missingDepError).toBeDefined();
      expect(missingDepError?.message).toContain('nonexistent');
      expect(missingDepError?.nodeId).toBe('b');
    });

    it('should detect multiple missing dependencies', () => {
      const dag: DAG = {
        version: 'multi-missing',
        nodes: [
          { nodeId: 'a', type: 'patch', state: 'BLOCKED', deps: ['x', 'y', 'z'], payload: {} }
        ],
        edges: []
      };

      const result = validateDAG(dag);
      expect(result.valid).toBe(false);
      
      const missingDepErrors = result.errors.filter(e => e.code === 'MISSING_DEP');
      expect(missingDepErrors.length).toBeGreaterThan(0);
    });

    it('should detect self-loop as cycle', () => {
      const dag: DAG = {
        version: 'self-loop',
        nodes: [
          { nodeId: 'a', type: 'patch', state: 'BLOCKED', deps: ['a'], payload: {} }
        ],
        edges: [{ from: 'a', to: 'a' }]
      };

      const result = validateDAG(dag);
      expect(result.valid).toBe(false);
      
      const cycleError = result.errors.find(e => e.code === 'CYCLE_DETECTED');
      expect(cycleError).toBeDefined();
    });
  });

  describe('createDAGVersion', () => {
    it('should create root DAG version with correct format', () => {
      const nodes: Node[] = [
        { nodeId: 'a', type: 'patch', state: 'BLOCKED', deps: [], payload: {} }
      ];
      const edges: Edge[] = [];

      const dag = createDAGVersion(null, nodes, edges);

      expect(dag.version).toMatch(/^dag-root-\d+-[a-f0-9]+$/);
      expect(dag.nodes).toEqual(nodes);
      expect(dag.edges).toEqual(edges);
    });

    it('should create child DAG version with parent reference', () => {
      const nodes: Node[] = [
        { nodeId: 'a', type: 'patch', state: 'BLOCKED', deps: [], payload: {} }
      ];
      const edges: Edge[] = [];
      const parentVersion = 'dag-root-1234567890-abc123';

      const dag = createDAGVersion(parentVersion, nodes, edges);

      expect(dag.version).toMatch(/^dag-dag-root-1234567890-abc123-\d+-[a-f0-9]+$/);
      expect(dag.nodes).toEqual(nodes);
      expect(dag.edges).toEqual(edges);
    });

    it('should produce same version for identical inputs at same timestamp', () => {
      const nodes: Node[] = [
        { nodeId: 'a', type: 'patch', state: 'BLOCKED', deps: [], payload: {} }
      ];
      const edges: Edge[] = [];

      // Mock timestamp for determinism
      const timestamp = Date.now();
      const dag1 = createDAGVersion(null, nodes, edges);
      const dag2 = createDAGVersion(null, nodes, edges);

      // Versions should be different due to timestamp (unless created in same millisecond)
      // But the hash component should be consistent for same structure
      const hash1 = dag1.version.split('-').pop();
      const hash2 = dag2.version.split('-').pop();
      expect(hash1).toBe(hash2);
    });

    it('should produce different versions for different node structures', () => {
      const nodes1: Node[] = [
        { nodeId: 'a', type: 'patch', state: 'BLOCKED', deps: [], payload: {} }
      ];
      const nodes2: Node[] = [
        { nodeId: 'b', type: 'patch', state: 'BLOCKED', deps: [], payload: {} }
      ];

      const dag1 = createDAGVersion(null, nodes1, []);
      const dag2 = createDAGVersion(null, nodes2, []);

      const hash1 = dag1.version.split('-').pop();
      const hash2 = dag2.version.split('-').pop();
      expect(hash1).not.toBe(hash2);
    });
  });

  describe('getReadyNodes', () => {
    it('should return nodes with all dependencies COMPLETED', () => {
      const dag: DAG = {
        version: 'test',
        nodes: [
          { nodeId: 'a', type: 'patch', state: 'COMPLETED', deps: [], payload: {} },
          { nodeId: 'b', type: 'patch', state: 'COMPLETED', deps: ['a'], payload: {} },
          { nodeId: 'c', type: 'patch', state: 'BLOCKED', deps: ['a', 'b'], payload: {} },
          { nodeId: 'd', type: 'patch', state: 'BLOCKED', deps: ['a'], payload: {} },
          { nodeId: 'e', type: 'patch', state: 'BLOCKED', deps: ['c'], payload: {} }
        ],
        edges: [
          { from: 'a', to: 'b' },
          { from: 'a', to: 'c' },
          { from: 'b', to: 'c' },
          { from: 'a', to: 'd' },
          { from: 'c', to: 'e' }
        ]
      };

      const ready = getReadyNodes(dag);
      
      // Nodes 'c' and 'd' should be ready (both deps of 'a' and 'b' are COMPLETED)
      expect(ready).toHaveLength(2);
      const readyIds = ready.map(n => n.nodeId).sort();
      expect(readyIds).toEqual(['c', 'd']);
    });

    it('should return empty array when no nodes are ready', () => {
      const dag: DAG = {
        version: 'test',
        nodes: [
          { nodeId: 'a', type: 'patch', state: 'RUNNING', deps: [], payload: {} },
          { nodeId: 'b', type: 'patch', state: 'BLOCKED', deps: ['a'], payload: {} }
        ],
        edges: [{ from: 'a', to: 'b' }]
      };

      const ready = getReadyNodes(dag);
      expect(ready).toHaveLength(0);
    });

    it('should return only BLOCKED nodes with all dependencies COMPLETED', () => {
      const dag: DAG = {
        version: 'test',
        nodes: [
          { nodeId: 'a', type: 'patch', state: 'BLOCKED', deps: [], payload: {} },
          { nodeId: 'b', type: 'patch', state: 'READY', deps: [], payload: {} }
        ],
        edges: []
      };

      const ready = getReadyNodes(dag);
      
      expect(ready).toHaveLength(1);
      expect(ready[0].nodeId).toBe('a');
      expect(ready[0].state).toBe('BLOCKED');
    });

    it('should not return COMPLETED nodes', () => {
      const dag: DAG = {
        version: 'test',
        nodes: [
          { nodeId: 'a', type: 'patch', state: 'COMPLETED', deps: [], payload: {} }
        ],
        edges: []
      };

      const ready = getReadyNodes(dag);
      expect(ready).toHaveLength(0);
    });

    it('should return nodes sorted by nodeId for determinism', () => {
      const dag: DAG = {
        version: 'test',
        nodes: [
          { nodeId: 'd', type: 'patch', state: 'BLOCKED', deps: [], payload: {} },
          { nodeId: 'b', type: 'patch', state: 'BLOCKED', deps: [], payload: {} },
          { nodeId: 'a', type: 'patch', state: 'BLOCKED', deps: [], payload: {} },
          { nodeId: 'c', type: 'patch', state: 'BLOCKED', deps: [], payload: {} }
        ],
        edges: []
      };

      const ready = getReadyNodes(dag);
      const readyIds = ready.map(n => n.nodeId);
      expect(readyIds).toEqual(['a', 'b', 'c', 'd']);
    });
  });
});
