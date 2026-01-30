import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { DispatchAgent, ExecuteTool, CollectResult, AbortExecution } from './executor.js';
import { createToolContext } from './tool-context.js';
import type { Node } from '../contracts/node.schema.js';
import type { AgentContext, AgentHandle } from './types.js';

describe('Executor', () => {
  describe('DispatchAgent', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('should create agent handle with unique ID and abort controller', () => {
      const node: Node = {
        nodeId: 'node-1',
        type: 'patch',
        state: 'PENDING',
        deps: [],
        payload: {}
      };

      const agentContext: AgentContext = {
        nodeId: 'node-1',
        taskDescription: 'Implement feature',
        boundedContext: { subsystems: [] },
        allowedTools: ['read', 'write'],
        timeout: 60000,
        abortSignal: new AbortController().signal
      };

      const handle = DispatchAgent(node, agentContext);

      expect(handle.nodeId).toBe('node-1');
      expect(handle.startedAt).toBeInstanceOf(Date);
      expect(handle.abortController).toBeInstanceOf(AbortController);
      expect(handle.abortController.signal.aborted).toBe(false);
    });

    it('should create handles with unique timestamps', async () => {
      const node: Node = {
        nodeId: 'node-1',
        type: 'patch',
        state: 'PENDING',
        deps: [],
        payload: {}
      };

      const agentContext: AgentContext = {
        nodeId: 'node-1',
        taskDescription: 'Task',
        boundedContext: { subsystems: [] },
        allowedTools: ['read'],
        timeout: 60000,
        abortSignal: new AbortController().signal
      };

      const handle1 = DispatchAgent(node, agentContext);
      
      vi.advanceTimersByTime(10);
      
      const handle2 = DispatchAgent(node, agentContext);

      expect(handle2.startedAt.getTime()).toBeGreaterThanOrEqual(handle1.startedAt.getTime());
    });
  });

  describe('AbortExecution', () => {
    it('should abort execution via abort controller', () => {
      const node: Node = {
        nodeId: 'node-1',
        type: 'patch',
        state: 'PENDING',
        deps: [],
        payload: {}
      };

      const agentContext: AgentContext = {
        nodeId: 'node-1',
        taskDescription: 'Task',
        boundedContext: { subsystems: [] },
        allowedTools: ['read'],
        timeout: 60000,
        abortSignal: new AbortController().signal
      };

      const handle = DispatchAgent(node, agentContext);
      
      expect(handle.abortController.signal.aborted).toBe(false);

      AbortExecution(handle);

      expect(handle.abortController.signal.aborted).toBe(true);
    });

    it('should trigger abort event listeners', () => {
      const node: Node = {
        nodeId: 'node-1',
        type: 'patch',
        state: 'PENDING',
        deps: [],
        payload: {}
      };

      const agentContext: AgentContext = {
        nodeId: 'node-1',
        taskDescription: 'Task',
        boundedContext: { subsystems: [] },
        allowedTools: ['read'],
        timeout: 60000,
        abortSignal: new AbortController().signal
      };

      const handle = DispatchAgent(node, agentContext);
      const abortHandler = vi.fn();

      handle.abortController.signal.addEventListener('abort', abortHandler);

      AbortExecution(handle);

      expect(abortHandler).toHaveBeenCalledTimes(1);
    });
  });

  describe('CollectResult', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('should return success result for completed execution', async () => {
      const node: Node = {
        nodeId: 'node-1',
        type: 'patch',
        state: 'PENDING',
        deps: [],
        payload: {}
      };

      const agentContext: AgentContext = {
        nodeId: 'node-1',
        taskDescription: 'Task',
        boundedContext: { subsystems: [] },
        allowedTools: ['read'],
        timeout: 60000,
        abortSignal: new AbortController().signal
      };

      const handle = DispatchAgent(node, agentContext);

      const resultPromise = CollectResult(handle);
      await vi.advanceTimersByTimeAsync(10);
      const result = await resultPromise;

      expect(result.ok).toBe(true);
      expect(result.output).toBeDefined();
      expect(result.error).toBeUndefined();
    });

    it('should return error result for aborted execution', async () => {
      const node: Node = {
        nodeId: 'node-1',
        type: 'patch',
        state: 'PENDING',
        deps: [],
        payload: {}
      };

      const agentContext: AgentContext = {
        nodeId: 'node-1',
        taskDescription: 'Task',
        boundedContext: { subsystems: [] },
        allowedTools: ['read'],
        timeout: 60000,
        abortSignal: new AbortController().signal
      };

      const handle = DispatchAgent(node, agentContext);
      
      AbortExecution(handle);

      const result = await CollectResult(handle);

      expect(result.ok).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error?.code).toBe('EXECUTION_ABORTED');
      expect(result.output).toBeUndefined();
    });

    it('should include abort message in error', async () => {
      const node: Node = {
        nodeId: 'node-1',
        type: 'patch',
        state: 'PENDING',
        deps: [],
        payload: {}
      };

      const agentContext: AgentContext = {
        nodeId: 'node-1',
        taskDescription: 'Task',
        boundedContext: { subsystems: [] },
        allowedTools: ['read'],
        timeout: 60000,
        abortSignal: new AbortController().signal
      };

      const handle = DispatchAgent(node, agentContext);
      
      AbortExecution(handle);

      const result = await CollectResult(handle);

      expect(result.error?.message).toContain('aborted');
    });
  });

  describe('ExecuteTool', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('should execute tool and return success result', async () => {
      const handle: AgentHandle = {
        nodeId: 'node-1',
        startedAt: new Date(),
        abortController: new AbortController()
      };

      const toolContext = createToolContext(handle, 'session-1');

      const resultPromise = ExecuteTool('read', { path: 'file.ts' }, toolContext);
      await vi.advanceTimersByTimeAsync(10);
      const result = await resultPromise;

      expect(result.ok).toBe(true);
      expect(result.toolId).toBe('read');
      expect(result.durationMs).toBeGreaterThanOrEqual(0);
    });

    it('should validate toolId is non-empty', async () => {
      const handle: AgentHandle = {
        nodeId: 'node-1',
        startedAt: new Date(),
        abortController: new AbortController()
      };

      const toolContext = createToolContext(handle, 'session-1');

      await expect(ExecuteTool('', { path: 'file.ts' }, toolContext))
        .rejects.toThrow('toolId');
    });

    it('should validate args is an object', async () => {
      const handle: AgentHandle = {
        nodeId: 'node-1',
        startedAt: new Date(),
        abortController: new AbortController()
      };

      const toolContext = createToolContext(handle, 'session-1');

      await expect(ExecuteTool('read', null as any, toolContext))
        .rejects.toThrow();
    });

    it('should throw EXECUTION_ABORTED when abort signal is already triggered', async () => {
      const handle: AgentHandle = {
        nodeId: 'node-1',
        startedAt: new Date(),
        abortController: new AbortController()
      };

      const toolContext = createToolContext(handle, 'session-1');

      handle.abortController.abort();

      await expect(ExecuteTool('read', { path: 'file.ts' }, toolContext))
        .rejects.toThrow('EXECUTION_ABORTED');
    });

    it('should respect abort signal triggered during execution', async () => {
      const handle: AgentHandle = {
        nodeId: 'node-1',
        startedAt: new Date(),
        abortController: new AbortController()
      };

      const toolContext = createToolContext(handle, 'session-1');

      const executePromise = ExecuteTool('read', { path: 'file.ts' }, toolContext);
      
      handle.abortController.abort();

      await expect(executePromise).rejects.toThrow('EXECUTION_ABORTED');
    });

    it('should return mock ToolResult structure', async () => {
      const handle: AgentHandle = {
        nodeId: 'node-1',
        startedAt: new Date(),
        abortController: new AbortController()
      };

      const toolContext = createToolContext(handle, 'session-1');

      const resultPromise = ExecuteTool('read', { path: 'file.ts' }, toolContext);
      await vi.advanceTimersByTimeAsync(10);
      const result = await resultPromise;

      expect(result).toHaveProperty('toolId');
      expect(result).toHaveProperty('ok');
      expect(result).toHaveProperty('durationMs');
      expect(typeof result.toolId).toBe('string');
      expect(typeof result.ok).toBe('boolean');
      expect(typeof result.durationMs).toBe('number');
    });
  });
});
