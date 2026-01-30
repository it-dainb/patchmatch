import { describe, it, expect } from 'vitest';
import { createToolContext } from './tool-context.js';
import type { AgentHandle } from './types.js';

describe('ToolContext', () => {
  describe('createToolContext', () => {
    it('should create tool context with nodeId from handle', () => {
      const handle: AgentHandle = {
        nodeId: 'node-1',
        startedAt: new Date(),
        abortController: new AbortController()
      };

      const toolContext = createToolContext(handle, 'session-1');

      expect(toolContext.nodeId).toBe('node-1');
    });

    it('should create tool context with sessionId', () => {
      const handle: AgentHandle = {
        nodeId: 'node-1',
        startedAt: new Date(),
        abortController: new AbortController()
      };

      const toolContext = createToolContext(handle, 'session-123');

      expect(toolContext.sessionId).toBe('session-123');
    });

    it('should create tool context with abort signal from handle', () => {
      const handle: AgentHandle = {
        nodeId: 'node-1',
        startedAt: new Date(),
        abortController: new AbortController()
      };

      const toolContext = createToolContext(handle, 'session-1');

      expect(toolContext.abortSignal).toBe(handle.abortController.signal);
    });

    it('should create tool context with default timeout', () => {
      const handle: AgentHandle = {
        nodeId: 'node-1',
        startedAt: new Date(),
        abortController: new AbortController()
      };

      const toolContext = createToolContext(handle, 'session-1');

      expect(toolContext.timeoutMs).toBe(30000);
    });

    it('should create tool context with custom timeout', () => {
      const handle: AgentHandle = {
        nodeId: 'node-1',
        startedAt: new Date(),
        abortController: new AbortController()
      };

      const toolContext = createToolContext(handle, 'session-1', 60000);

      expect(toolContext.timeoutMs).toBe(60000);
    });

    it('should reflect abort signal state changes', () => {
      const handle: AgentHandle = {
        nodeId: 'node-1',
        startedAt: new Date(),
        abortController: new AbortController()
      };

      const toolContext = createToolContext(handle, 'session-1');

      expect(toolContext.abortSignal.aborted).toBe(false);

      handle.abortController.abort();

      expect(toolContext.abortSignal.aborted).toBe(true);
    });

    it('should create distinct contexts for same handle', () => {
      const handle: AgentHandle = {
        nodeId: 'node-1',
        startedAt: new Date(),
        abortController: new AbortController()
      };

      const context1 = createToolContext(handle, 'session-1', 30000);
      const context2 = createToolContext(handle, 'session-2', 60000);

      expect(context1.sessionId).toBe('session-1');
      expect(context2.sessionId).toBe('session-2');
      expect(context1.timeoutMs).toBe(30000);
      expect(context2.timeoutMs).toBe(60000);
      expect(context1.abortSignal).toBe(context2.abortSignal);
    });
  });
});
