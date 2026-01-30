import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { validateAgentContract, checkAuthorityScope, createAgentContext } from './boundary.js';
import { createTimeoutController } from './timeout.js';
import type { AgentContract } from '../contracts/agent.schema.js';
import type { Node } from '../contracts/node.schema.js';
import type { Operation } from './types.js';
import { MAX_ARTIFACT_SIZE } from '../context/types.js';

describe('Agent Boundary Layer', () => {
  describe('validateAgentContract', () => {
    it('should accept valid contract', () => {
      const contract: AgentContract = {
        nodeId: 'node-1',
        taskDescription: 'Implement feature X',
        context: {
          subsystems: ['planning'],
          relatedFiles: ['src/main.ts']
        },
        authorityScope: 'read-only',
        timeout: 60000,
        outputSchema: {}
      };

      const result = validateAgentContract(contract);
      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should reject contract with empty nodeId', () => {
      const contract: AgentContract = {
        nodeId: '',
        taskDescription: 'Task',
        context: { subsystems: [] },
        authorityScope: 'read-only',
        timeout: 60000,
        outputSchema: {}
      };

      const result = validateAgentContract(contract);
      expect(result.valid).toBe(false);
      expect(result.error?.code).toBe('INVALID_NODE_ID');
    });

    it('should reject contract with empty taskDescription', () => {
      const contract: AgentContract = {
        nodeId: 'node-1',
        taskDescription: '',
        context: { subsystems: [] },
        authorityScope: 'read-only',
        timeout: 60000,
        outputSchema: {}
      };

      const result = validateAgentContract(contract);
      expect(result.valid).toBe(false);
      expect(result.error?.code).toBe('INVALID_TASK_DESCRIPTION');
    });

    it('should reject contract with negative timeout', () => {
      const contract: AgentContract = {
        nodeId: 'node-1',
        taskDescription: 'Task',
        context: { subsystems: [] },
        authorityScope: 'read-only',
        timeout: -1000,
        outputSchema: {}
      };

      const result = validateAgentContract(contract);
      expect(result.valid).toBe(false);
      expect(result.error?.code).toBe('INVALID_TIMEOUT');
    });

    it('should reject contract with zero timeout', () => {
      const contract: AgentContract = {
        nodeId: 'node-1',
        taskDescription: 'Task',
        context: { subsystems: [] },
        authorityScope: 'read-only',
        timeout: 0,
        outputSchema: {}
      };

      const result = validateAgentContract(contract);
      expect(result.valid).toBe(false);
      expect(result.error?.code).toBe('INVALID_TIMEOUT');
    });

    it('should reject contract with timeout exceeding 5 minutes', () => {
      const contract: AgentContract = {
        nodeId: 'node-1',
        taskDescription: 'Task',
        context: { subsystems: [] },
        authorityScope: 'read-only',
        timeout: 300001, // 5 minutes + 1ms
        outputSchema: {}
      };

      const result = validateAgentContract(contract);
      expect(result.valid).toBe(false);
      expect(result.error?.code).toBe('TIMEOUT_EXCEEDED');
    });

    it('should accept contract with exactly 5 minute timeout', () => {
      const contract: AgentContract = {
        nodeId: 'node-1',
        taskDescription: 'Task',
        context: { subsystems: [] },
        authorityScope: 'read-only',
        timeout: 300000,
        outputSchema: {}
      };

      const result = validateAgentContract(contract);
      expect(result.valid).toBe(true);
    });

    it('should reject contract with invalid authorityScope', () => {
      const contract = {
        nodeId: 'node-1',
        taskDescription: 'Task',
        context: { subsystems: [] },
        authorityScope: 'invalid-scope',
        timeout: 60000,
        outputSchema: {}
      };

      const result = validateAgentContract(contract as any);
      expect(result.valid).toBe(false);
      expect(result.error?.code).toBe('INVALID_AUTHORITY_SCOPE');
    });

    it('should reject contract with context exceeding size limit', () => {
      const largeContext = 'x'.repeat(MAX_ARTIFACT_SIZE + 1);
      const contract: AgentContract = {
        nodeId: 'node-1',
        taskDescription: 'Task',
        context: {
          subsystems: [largeContext]
        },
        authorityScope: 'read-only',
        timeout: 60000,
        outputSchema: {}
      };

      const result = validateAgentContract(contract);
      expect(result.valid).toBe(false);
      expect(result.error?.code).toBe('CONTEXT_SIZE_EXCEEDED');
    });
  });

  describe('checkAuthorityScope', () => {
    const baseContract: AgentContract = {
      nodeId: 'node-1',
      taskDescription: 'Task',
      context: { subsystems: [] },
      authorityScope: 'read-only',
      timeout: 60000,
      outputSchema: {}
    };

    describe('read-only scope', () => {
      it('should allow read operations', () => {
        const contract = { ...baseContract, authorityScope: 'read-only' as const };
        const operation: Operation = { type: 'read', path: 'src/main.ts' };
        
        expect(checkAuthorityScope(contract, operation)).toBe(true);
      });

      it('should deny write operations', () => {
        const contract = { ...baseContract, authorityScope: 'read-only' as const };
        const operation: Operation = { type: 'write', path: 'src/main.ts' };
        
        expect(checkAuthorityScope(contract, operation)).toBe(false);
      });
    });

    describe('write-single scope', () => {
      it('should allow read operations', () => {
        const contract = { 
          ...baseContract, 
          authorityScope: 'write-single' as const,
          context: { subsystems: [], targetFile: 'src/main.ts' }
        };
        const operation: Operation = { type: 'read', path: 'src/utils.ts' };
        
        expect(checkAuthorityScope(contract, operation)).toBe(true);
      });

      it('should allow write to exact target file', () => {
        const contract = { 
          ...baseContract, 
          authorityScope: 'write-single' as const,
          context: { subsystems: [], targetFile: 'src/main.ts' }
        };
        const operation: Operation = { type: 'write', path: 'src/main.ts' };
        
        expect(checkAuthorityScope(contract, operation)).toBe(true);
      });

      it('should deny write to different file', () => {
        const contract = { 
          ...baseContract, 
          authorityScope: 'write-single' as const,
          context: { subsystems: [], targetFile: 'src/main.ts' }
        };
        const operation: Operation = { type: 'write', path: 'src/utils.ts' };
        
        expect(checkAuthorityScope(contract, operation)).toBe(false);
      });

      it('should deny write when targetFile is missing', () => {
        const contract = { 
          ...baseContract, 
          authorityScope: 'write-single' as const
        };
        const operation: Operation = { type: 'write', path: 'src/main.ts' };
        
        expect(checkAuthorityScope(contract, operation)).toBe(false);
      });
    });

    describe('write-scoped scope', () => {
      it('should allow read operations', () => {
        const contract = { 
          ...baseContract, 
          authorityScope: 'write-scoped' as const,
          context: { subsystems: [], scopePattern: 'src/**/*.ts' }
        };
        const operation: Operation = { type: 'read', path: 'README.md' };
        
        expect(checkAuthorityScope(contract, operation)).toBe(true);
      });

      it('should allow write to file matching glob pattern', () => {
        const contract = { 
          ...baseContract, 
          authorityScope: 'write-scoped' as const,
          context: { subsystems: [], scopePattern: 'src/**/*.ts' }
        };
        const operation: Operation = { type: 'write', path: 'src/main.ts' };
        
        expect(checkAuthorityScope(contract, operation)).toBe(true);
      });

      it('should allow write to nested file matching glob pattern', () => {
        const contract = { 
          ...baseContract, 
          authorityScope: 'write-scoped' as const,
          context: { subsystems: [], scopePattern: 'src/**/*.ts' }
        };
        const operation: Operation = { type: 'write', path: 'src/utils/helper.ts' };
        
        expect(checkAuthorityScope(contract, operation)).toBe(true);
      });

      it('should deny write to file not matching glob pattern', () => {
        const contract = { 
          ...baseContract, 
          authorityScope: 'write-scoped' as const,
          context: { subsystems: [], scopePattern: 'src/**/*.ts' }
        };
        const operation: Operation = { type: 'write', path: 'README.md' };
        
        expect(checkAuthorityScope(contract, operation)).toBe(false);
      });

      it('should deny write when scopePattern is missing', () => {
        const contract = { 
          ...baseContract, 
          authorityScope: 'write-scoped' as const
        };
        const operation: Operation = { type: 'write', path: 'src/main.ts' };
        
        expect(checkAuthorityScope(contract, operation)).toBe(false);
      });
    });

    describe('write-full scope', () => {
      it('should allow all read operations', () => {
        const contract = { ...baseContract, authorityScope: 'write-full' as const };
        const operation: Operation = { type: 'read', path: 'any/file.ts' };
        
        expect(checkAuthorityScope(contract, operation)).toBe(true);
      });

      it('should allow all write operations', () => {
        const contract = { ...baseContract, authorityScope: 'write-full' as const };
        const operation: Operation = { type: 'write', path: 'any/file.ts' };
        
        expect(checkAuthorityScope(contract, operation)).toBe(true);
      });
    });
  });

  describe('createAgentContext', () => {
    it('should create valid agent context from node and contract', () => {
      const node: Node = {
        nodeId: 'node-1',
        type: 'patch',
        state: 'PENDING',
        deps: ['node-0'],
        payload: {}
      };

      const contract: AgentContract = {
        nodeId: 'node-1',
        taskDescription: 'Implement feature X',
        context: {
          subsystems: ['planning'],
          relatedFiles: ['src/main.ts']
        },
        authorityScope: 'write-single',
        timeout: 60000,
        outputSchema: {}
      };

      const agentContext = createAgentContext(node, contract);

      expect(agentContext.nodeId).toBe('node-1');
      expect(agentContext.taskDescription).toBe('Implement feature X');
      expect(agentContext.boundedContext).toEqual(contract.context);
      expect(agentContext.allowedTools).toBeInstanceOf(Array);
      expect(agentContext.timeout).toBe(60000);
      expect(agentContext.abortSignal).toBeInstanceOf(AbortSignal);
    });

    it('should include appropriate tools for read-only authority', () => {
      const node: Node = {
        nodeId: 'node-1',
        type: 'analysis',
        state: 'PENDING',
        deps: [],
        payload: {}
      };

      const contract: AgentContract = {
        nodeId: 'node-1',
        taskDescription: 'Analyze code',
        context: { subsystems: [] },
        authorityScope: 'read-only',
        timeout: 60000,
        outputSchema: {}
      };

      const agentContext = createAgentContext(node, contract);

      expect(agentContext.allowedTools).toContain('read');
      expect(agentContext.allowedTools).not.toContain('write');
    });

    it('should include write tools for write-single authority', () => {
      const node: Node = {
        nodeId: 'node-1',
        type: 'patch',
        state: 'PENDING',
        deps: [],
        payload: {}
      };

      const contract: AgentContract = {
        nodeId: 'node-1',
        taskDescription: 'Modify file',
        context: { subsystems: [], targetFile: 'src/main.ts' },
        authorityScope: 'write-single',
        timeout: 60000,
        outputSchema: {}
      };

      const agentContext = createAgentContext(node, contract);

      expect(agentContext.allowedTools).toContain('read');
      expect(agentContext.allowedTools).toContain('write');
    });

    it('should not leak full plan or session history', () => {
      const node: Node = {
        nodeId: 'node-1',
        type: 'patch',
        state: 'PENDING',
        deps: [],
        payload: { secretData: 'should not leak' }
      };

      const contract: AgentContract = {
        nodeId: 'node-1',
        taskDescription: 'Task',
        context: { subsystems: [] },
        authorityScope: 'read-only',
        timeout: 60000,
        outputSchema: {}
      };

      const agentContext = createAgentContext(node, contract);

      expect(agentContext).not.toHaveProperty('payload');
      expect(agentContext).not.toHaveProperty('secretData');
      expect(Object.keys(agentContext)).toEqual([
        'nodeId',
        'taskDescription',
        'boundedContext',
        'allowedTools',
        'timeout',
        'abortSignal'
      ]);
    });
  });

  describe('Timeout Controller', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('should create abort controller with timeout', () => {
      const { abortController, cleanup } = createTimeoutController(1000);

      expect(abortController).toBeInstanceOf(AbortController);
      expect(abortController.signal.aborted).toBe(false);
      
      cleanup();
    });

    it('should abort signal after timeout', () => {
      const { abortController, cleanup } = createTimeoutController(1000);

      expect(abortController.signal.aborted).toBe(false);

      vi.advanceTimersByTime(1000);

      expect(abortController.signal.aborted).toBe(true);
      
      cleanup();
    });

    it('should not abort if cleanup called before timeout', () => {
      const { abortController, cleanup } = createTimeoutController(1000);

      expect(abortController.signal.aborted).toBe(false);

      cleanup();
      vi.advanceTimersByTime(1000);

      expect(abortController.signal.aborted).toBe(false);
    });

    it('should trigger abort event when timeout fires', () => {
      const { abortController, cleanup } = createTimeoutController(1000);
      const abortHandler = vi.fn();

      abortController.signal.addEventListener('abort', abortHandler);

      vi.advanceTimersByTime(1000);

      expect(abortHandler).toHaveBeenCalledTimes(1);
      
      cleanup();
    });

    it('should not trigger abort event if cleaned up', () => {
      const { abortController, cleanup } = createTimeoutController(1000);
      const abortHandler = vi.fn();

      abortController.signal.addEventListener('abort', abortHandler);

      cleanup();
      vi.advanceTimersByTime(1000);

      expect(abortHandler).not.toHaveBeenCalled();
    });
  });
});
