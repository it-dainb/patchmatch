import { describe, test, expect } from 'vitest';
import { buildDAG } from './builder.js';
import { validateDAG } from './validator.js';
import { decomposeTask } from './decompose.js';
import { extendDAG } from './extend.js';
import type { Intent } from '../contracts/intent.schema.js';
import type { Node } from '../contracts/node.schema.js';
import type { Edge } from '../contracts/dag.schema.js';

describe('Planning Subsystem', () => {
  describe('buildDAG', () => {
    test('should build DAG from intent with all subsystems', () => {
      const intent: Intent = {
        requestId: 'req-001',
        goal: 'Fix bug in auth module',
        constraints: [],
        subsystems: ['orchestrator', 'context', 'planning', 'execution', 'tool_integration', 'verification', 'recovery', 'observability', 'persistence', 'cli_tui'],
        acceptance: ['Tests pass']
      };

      const dag = buildDAG(intent);

      expect(dag.version).toMatch(/^dag-root-\d+-[a-f0-9]{8}$/);
      expect(dag.nodes).toHaveLength(10);
      expect(dag.edges).toHaveLength(9); // Linear chain
    });

    test('should produce deterministic node ordering in canonical order', () => {
      const intent: Intent = {
        requestId: 'req-002',
        goal: 'Test ordering',
        constraints: [],
        subsystems: ['cli_tui', 'orchestrator', 'persistence', 'context'], // Shuffled
        acceptance: []
      };

      const dag = buildDAG(intent);

      // Should be sorted in canonical order
      const nodeIds = dag.nodes.map(n => n.nodeId);
      expect(nodeIds).toEqual(['orchestrator', 'context', 'persistence', 'cli_tui']);
    });

    test('should tag patch nodes with type=patch', () => {
      const intent: Intent = {
        requestId: 'req-003',
        goal: 'Test patch nodes',
        constraints: [],
        subsystems: ['orchestrator', 'planning', 'execution', 'tool_integration', 'persistence', 'cli_tui'],
        acceptance: []
      };

      const dag = buildDAG(intent);

      const patchNodes = dag.nodes.filter(n => n.type === 'patch');
      expect(patchNodes).toHaveLength(6);
      expect(patchNodes.map(n => n.nodeId).sort()).toEqual([
        'cli_tui', 'execution', 'orchestrator', 'persistence', 'planning', 'tool_integration'
      ]);
    });

    test('should tag analysis nodes with type=analysis', () => {
      const intent: Intent = {
        requestId: 'req-004',
        goal: 'Test analysis nodes',
        constraints: [],
        subsystems: ['context', 'verification', 'observability', 'recovery'],
        acceptance: []
      };

      const dag = buildDAG(intent);

      const analysisNodes = dag.nodes.filter(n => n.type === 'analysis');
      expect(analysisNodes).toHaveLength(4);
      expect(analysisNodes.map(n => n.nodeId).sort()).toEqual([
        'context', 'observability', 'recovery', 'verification'
      ]);
    });

    test('should create edges following canonical dependency order', () => {
      const intent: Intent = {
        requestId: 'req-005',
        goal: 'Test edges',
        constraints: [],
        subsystems: ['orchestrator', 'context', 'planning', 'execution'],
        acceptance: []
      };

      const dag = buildDAG(intent);

      expect(dag.edges).toEqual([
        { from: 'orchestrator', to: 'context' },
        { from: 'context', to: 'planning' },
        { from: 'planning', to: 'execution' }
      ]);
    });

    test('should set all nodes to BLOCKED state initially', () => {
      const intent: Intent = {
        requestId: 'req-006',
        goal: 'Test initial state',
        constraints: [],
        subsystems: ['orchestrator', 'context'],
        acceptance: []
      };

      const dag = buildDAG(intent);

      expect(dag.nodes.every(n => n.state === 'BLOCKED')).toBe(true);
    });

    test('should set correct deps for each node', () => {
      const intent: Intent = {
        requestId: 'req-007',
        goal: 'Test dependencies',
        constraints: [],
        subsystems: ['orchestrator', 'context', 'planning'],
        acceptance: []
      };

      const dag = buildDAG(intent);

      expect(dag.nodes.find(n => n.nodeId === 'orchestrator')?.deps).toEqual([]);
      expect(dag.nodes.find(n => n.nodeId === 'context')?.deps).toEqual(['orchestrator']);
      expect(dag.nodes.find(n => n.nodeId === 'planning')?.deps).toEqual(['context']);
    });

    test('should reject unknown subsystem with UNKNOWN_SUBSYSTEM error', () => {
      const intent: Intent = {
        requestId: 'req-008',
        goal: 'Test unknown subsystem',
        constraints: [],
        subsystems: ['orchestrator', 'unknown_module', 'context'],
        acceptance: []
      };

      expect(() => buildDAG(intent)).toThrow('UNKNOWN_SUBSYSTEM: unknown_module');
    });

    test('should de-duplicate subsystems preserving first occurrence', () => {
      const intent: Intent = {
        requestId: 'req-009',
        goal: 'Test deduplication',
        constraints: [],
        subsystems: ['orchestrator', 'context', 'orchestrator', 'context'],
        acceptance: []
      };

      const dag = buildDAG(intent);

      expect(dag.nodes).toHaveLength(2);
      expect(dag.nodes.map(n => n.nodeId)).toEqual(['orchestrator', 'context']);
    });

    test('should include requestId and goal in node payloads', () => {
      const intent: Intent = {
        requestId: 'req-010',
        goal: 'Test payload',
        constraints: ['constraint1'],
        subsystems: ['orchestrator'],
        acceptance: ['acceptance1']
      };

      const dag = buildDAG(intent);

      const node = dag.nodes[0];
      expect(node.payload).toMatchObject({
        requestId: 'req-010',
        goal: 'Test payload'
      });
    });
  });

  describe('validateDAG', () => {
    test('should re-export validation with planning context', () => {
      const intent: Intent = {
        requestId: 'req-011',
        goal: 'Test validation',
        constraints: [],
        subsystems: ['orchestrator', 'context'],
        acceptance: []
      };

      const dag = buildDAG(intent);
      const result = validateDAG(dag);

      expect(result.valid).toBe(true);
      expect(result.errors).toEqual([]);
    });

    test('should detect missing dependencies', () => {
      const intent: Intent = {
        requestId: 'req-012',
        goal: 'Test missing deps',
        constraints: [],
        subsystems: ['orchestrator', 'context'],
        acceptance: []
      };

      const dag = buildDAG(intent);
      
      // Manually corrupt the DAG to test validation
      dag.nodes[1].deps = ['nonexistent'];

      const result = validateDAG(dag);

      expect(result.valid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].code).toBe('MISSING_DEP');
    });
  });

  describe('decomposeTask', () => {
    test('should passthrough task as placeholder', () => {
      const task = {
        taskId: 'task-001',
        description: 'Implement feature X',
        subsystem: 'execution'
      };

      const subtasks = decomposeTask(task);

      expect(subtasks).toEqual([task]);
    });
  });

  describe('extendDAG', () => {
    test('should create new DAG version with parent link', () => {
      const intent: Intent = {
        requestId: 'req-013',
        goal: 'Test extension',
        constraints: [],
        subsystems: ['orchestrator', 'context'],
        acceptance: []
      };

      const originalDAG = buildDAG(intent);
      const originalVersion = originalDAG.version;

      const newNode: Node = {
        nodeId: 'planning',
        type: 'patch',
        state: 'BLOCKED',
        deps: ['context'],
        payload: { requestId: 'req-013', goal: 'Test extension' }
      };

      const newEdge: Edge = {
        from: 'context',
        to: 'planning'
      };

      const extendedDAG = extendDAG(originalDAG, [newNode], [newEdge]);

      expect(extendedDAG.version).not.toBe(originalVersion);
      expect(extendedDAG.version).toMatch(new RegExp(`^dag-${originalVersion.replace(/\./g, '\\.')}-\\d+-[a-f0-9]{8}$`));
      expect(extendedDAG.nodes).toHaveLength(3);
      expect(extendedDAG.edges).toHaveLength(2);
    });

    test('should merge nodes without duplicates', () => {
      const intent: Intent = {
        requestId: 'req-014',
        goal: 'Test merge',
        constraints: [],
        subsystems: ['orchestrator', 'context'],
        acceptance: []
      };

      const originalDAG = buildDAG(intent);

      const duplicateNode: Node = {
        nodeId: 'context', // Already exists
        type: 'analysis',
        state: 'BLOCKED',
        deps: ['orchestrator'],
        payload: { requestId: 'req-014', goal: 'Test merge' }
      };

      const newNode: Node = {
        nodeId: 'planning',
        type: 'patch',
        state: 'BLOCKED',
        deps: ['context'],
        payload: { requestId: 'req-014', goal: 'Test merge' }
      };

      const extendedDAG = extendDAG(originalDAG, [duplicateNode, newNode], []);

      // Should have 3 nodes (orchestrator, context, planning) - no duplicate context
      expect(extendedDAG.nodes).toHaveLength(3);
      expect(extendedDAG.nodes.map(n => n.nodeId).sort()).toEqual(['context', 'orchestrator', 'planning']);
    });

    test('should merge edges without duplicates', () => {
      const intent: Intent = {
        requestId: 'req-015',
        goal: 'Test edge merge',
        constraints: [],
        subsystems: ['orchestrator', 'context'],
        acceptance: []
      };

      const originalDAG = buildDAG(intent);

      const duplicateEdge: Edge = {
        from: 'orchestrator',
        to: 'context'
      };

      const newEdge: Edge = {
        from: 'context',
        to: 'planning'
      };

      const newNode: Node = {
        nodeId: 'planning',
        type: 'patch',
        state: 'BLOCKED',
        deps: ['context'],
        payload: { requestId: 'req-015', goal: 'Test edge merge' }
      };

      const extendedDAG = extendDAG(originalDAG, [newNode], [duplicateEdge, newEdge]);

      // Should have 2 edges (orchestrator->context, context->planning) - no duplicate
      expect(extendedDAG.edges).toHaveLength(2);
    });

    test('should validate the extended DAG', () => {
      const intent: Intent = {
        requestId: 'req-016',
        goal: 'Test validation on extend',
        constraints: [],
        subsystems: ['orchestrator'],
        acceptance: []
      };

      const originalDAG = buildDAG(intent);

      const invalidNode: Node = {
        nodeId: 'context',
        type: 'analysis',
        state: 'BLOCKED',
        deps: ['nonexistent'], // Invalid dependency
        payload: { requestId: 'req-016', goal: 'Test validation on extend' }
      };

      expect(() => extendDAG(originalDAG, [invalidNode], [])).toThrow();
    });

    test('should preserve immutability of original DAG', () => {
      const intent: Intent = {
        requestId: 'req-017',
        goal: 'Test immutability',
        constraints: [],
        subsystems: ['orchestrator', 'context'],
        acceptance: []
      };

      const originalDAG = buildDAG(intent);
      const originalNodeCount = originalDAG.nodes.length;
      const originalEdgeCount = originalDAG.edges.length;

      const newNode: Node = {
        nodeId: 'planning',
        type: 'patch',
        state: 'BLOCKED',
        deps: ['context'],
        payload: { requestId: 'req-017', goal: 'Test immutability' }
      };

      extendDAG(originalDAG, [newNode], []);

      // Original should be unchanged
      expect(originalDAG.nodes).toHaveLength(originalNodeCount);
      expect(originalDAG.edges).toHaveLength(originalEdgeCount);
    });
  });
});
