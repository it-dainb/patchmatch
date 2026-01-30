import { describe, it, expect } from 'vitest';
import { StateSchema, isValidTransition } from '../contracts/fsm.schema.js';
import { NodeSchema } from '../contracts/node.schema.js';
import { DAGSchema } from '../contracts/dag.schema.js';

describe('FSM Schema', () => {
  it('should validate all state enum values', () => {
    const states = ['BLOCKED', 'READY', 'CLAIMED', 'RUNNING', 'PENDING_REVIEW', 'COMPLETED', 'ERROR'];
    
    states.forEach(state => {
      expect(StateSchema.safeParse(state).success).toBe(true);
    });
  });

  it('should reject invalid state', () => {
    expect(StateSchema.safeParse('INVALID').success).toBe(false);
  });

  it('should validate legal state transitions', () => {
    expect(isValidTransition('BLOCKED', 'READY')).toBe(true);
    expect(isValidTransition('READY', 'CLAIMED')).toBe(true);
    expect(isValidTransition('RUNNING', 'COMPLETED')).toBe(true);
  });

  it('should reject illegal state transitions', () => {
    expect(isValidTransition('BLOCKED', 'COMPLETED')).toBe(false);
    expect(isValidTransition('READY', 'RUNNING')).toBe(false);
    expect(isValidTransition('COMPLETED', 'READY')).toBe(false);
  });
});

describe('Node Schema', () => {
  it('should validate valid node', () => {
    const node = {
      nodeId: 'node-001',
      type: 'patch',
      state: 'READY',
      deps: ['node-000'],
      payload: { description: 'Add feature X' }
    };
    
    const result = NodeSchema.safeParse(node);
    expect(result.success).toBe(true);
  });

  it('should reject node with invalid type', () => {
    const node = {
      nodeId: 'node-001',
      type: 'invalid',
      state: 'READY',
      deps: [],
      payload: {}
    };
    
    expect(NodeSchema.safeParse(node).success).toBe(false);
  });
});

describe('DAG Schema', () => {
  it('should validate valid DAG', () => {
    const dag = {
      version: '1.0.0',
      nodes: [
        { nodeId: 'n1', type: 'analysis', state: 'COMPLETED', deps: [], payload: {} },
        { nodeId: 'n2', type: 'patch', state: 'READY', deps: ['n1'], payload: {} }
      ],
      edges: [
        { from: 'n1', to: 'n2' }
      ]
    };
    
    const result = DAGSchema.safeParse(dag);
    expect(result.success).toBe(true);
  });

  it('should reject DAG missing required fields', () => {
    const dag = {
      version: '1.0.0',
      nodes: []
    };
    
    expect(DAGSchema.safeParse(dag).success).toBe(false);
  });
});
