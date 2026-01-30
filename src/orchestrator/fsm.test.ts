import { describe, it, expect } from 'vitest';
import { transitionState, canTransition, type TransitionResult } from './fsm.js';
import type { Node } from '../contracts/node.schema.js';
import type { State } from '../contracts/fsm.schema.js';

describe('FSM Operations', () => {
  describe('canTransition', () => {
    it('should allow BLOCKED → READY', () => {
      expect(canTransition('BLOCKED', 'READY')).toBe(true);
    });

    it('should allow READY → CLAIMED', () => {
      expect(canTransition('READY', 'CLAIMED')).toBe(true);
    });

    it('should allow READY → BLOCKED', () => {
      expect(canTransition('READY', 'BLOCKED')).toBe(true);
    });

    it('should allow CLAIMED → RUNNING', () => {
      expect(canTransition('CLAIMED', 'RUNNING')).toBe(true);
    });

    it('should allow CLAIMED → READY', () => {
      expect(canTransition('CLAIMED', 'READY')).toBe(true);
    });

    it('should allow RUNNING → PENDING_REVIEW', () => {
      expect(canTransition('RUNNING', 'PENDING_REVIEW')).toBe(true);
    });

    it('should allow RUNNING → COMPLETED', () => {
      expect(canTransition('RUNNING', 'COMPLETED')).toBe(true);
    });

    it('should allow RUNNING → ERROR', () => {
      expect(canTransition('RUNNING', 'ERROR')).toBe(true);
    });

    it('should allow PENDING_REVIEW → COMPLETED', () => {
      expect(canTransition('PENDING_REVIEW', 'COMPLETED')).toBe(true);
    });

    it('should allow PENDING_REVIEW → ERROR', () => {
      expect(canTransition('PENDING_REVIEW', 'ERROR')).toBe(true);
    });

    it('should allow ERROR → BLOCKED', () => {
      expect(canTransition('ERROR', 'BLOCKED')).toBe(true);
    });

    it('should not allow COMPLETED to transition', () => {
      expect(canTransition('COMPLETED', 'BLOCKED')).toBe(false);
      expect(canTransition('COMPLETED', 'READY')).toBe(false);
      expect(canTransition('COMPLETED', 'CLAIMED')).toBe(false);
      expect(canTransition('COMPLETED', 'RUNNING')).toBe(false);
      expect(canTransition('COMPLETED', 'PENDING_REVIEW')).toBe(false);
      expect(canTransition('COMPLETED', 'ERROR')).toBe(false);
    });

    it('should reject invalid transitions with INVALID_TRANSITION error', () => {
      expect(canTransition('BLOCKED', 'RUNNING')).toBe(false);
      expect(canTransition('BLOCKED', 'COMPLETED')).toBe(false);
      expect(canTransition('READY', 'RUNNING')).toBe(false);
      expect(canTransition('READY', 'COMPLETED')).toBe(false);
      expect(canTransition('CLAIMED', 'BLOCKED')).toBe(false);
      expect(canTransition('CLAIMED', 'COMPLETED')).toBe(false);
      expect(canTransition('RUNNING', 'READY')).toBe(false);
      expect(canTransition('RUNNING', 'CLAIMED')).toBe(false);
      expect(canTransition('PENDING_REVIEW', 'READY')).toBe(false);
      expect(canTransition('PENDING_REVIEW', 'RUNNING')).toBe(false);
      expect(canTransition('ERROR', 'READY')).toBe(false);
      expect(canTransition('ERROR', 'RUNNING')).toBe(false);
    });
  });

  describe('transitionState', () => {
    it('should successfully transition node from BLOCKED to READY', () => {
      const node: Node = {
        nodeId: 'test-node',
        type: 'patch',
        state: 'BLOCKED',
        deps: [],
        payload: {}
      };

      const result = transitionState(node, 'READY');
      
      expect(result.ok).toBe(true);
      expect(result.error).toBeUndefined();
      expect(result.node?.state).toBe('READY');
      expect(result.node?.nodeId).toBe('test-node');
    });

    it('should reject invalid transition with error code INVALID_TRANSITION', () => {
      const node: Node = {
        nodeId: 'test-node',
        type: 'patch',
        state: 'BLOCKED',
        deps: [],
        payload: {}
      };

      const result = transitionState(node, 'RUNNING');
      
      expect(result.ok).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.code).toBe('INVALID_TRANSITION');
      expect(result.error?.message).toContain('BLOCKED');
      expect(result.error?.message).toContain('RUNNING');
    });

    it('should not mutate original node on successful transition', () => {
      const node: Node = {
        nodeId: 'test-node',
        type: 'patch',
        state: 'READY',
        deps: [],
        payload: {}
      };

      const result = transitionState(node, 'CLAIMED');
      
      expect(node.state).toBe('READY');
      expect(result.node?.state).toBe('CLAIMED');
      expect(result.node).not.toBe(node);
    });

    it('should not mutate original node on failed transition', () => {
      const node: Node = {
        nodeId: 'test-node',
        type: 'patch',
        state: 'BLOCKED',
        deps: [],
        payload: {}
      };

      const result = transitionState(node, 'COMPLETED');
      
      expect(node.state).toBe('BLOCKED');
      expect(result.node).toBeUndefined();
    });

    it('should reject transition from COMPLETED', () => {
      const node: Node = {
        nodeId: 'test-node',
        type: 'patch',
        state: 'COMPLETED',
        deps: [],
        payload: {}
      };

      const result = transitionState(node, 'BLOCKED');
      
      expect(result.ok).toBe(false);
      expect(result.error?.code).toBe('INVALID_TRANSITION');
    });

    it('should handle full workflow path', () => {
      let node: Node = {
        nodeId: 'workflow-test',
        type: 'patch',
        state: 'BLOCKED',
        deps: [],
        payload: {}
      };

      let result = transitionState(node, 'READY');
      expect(result.ok).toBe(true);
      node = result.node!;

      result = transitionState(node, 'CLAIMED');
      expect(result.ok).toBe(true);
      node = result.node!;

      result = transitionState(node, 'RUNNING');
      expect(result.ok).toBe(true);
      node = result.node!;

      result = transitionState(node, 'COMPLETED');
      expect(result.ok).toBe(true);
      expect(result.node?.state).toBe('COMPLETED');
    });

    it('should preserve all node fields except state', () => {
      const node: Node = {
        nodeId: 'preserve-test',
        type: 'analysis',
        state: 'READY',
        deps: ['dep1', 'dep2'],
        payload: { foo: 'bar', nested: { value: 42 } }
      };

      const result = transitionState(node, 'CLAIMED');
      
      expect(result.ok).toBe(true);
      expect(result.node).toMatchObject({
        nodeId: 'preserve-test',
        type: 'analysis',
        state: 'CLAIMED',
        deps: ['dep1', 'dep2'],
        payload: { foo: 'bar', nested: { value: 42 } }
      });
    });
  });
});
