import { describe, test, expect, beforeEach } from 'vitest';
import { classifyError } from './classifier.js';
import { getRecoveryAction } from './policy.js';
import { executeRecovery } from './executor.js';
import type { ErrorClass, RecoveryContext, ToolResult } from './types.js';

describe('Recovery Engine', () => {
  describe('Error Classifier', () => {
    test('classifies network timeout errors as Class 1', () => {
      const error = new Error('ETIMEDOUT: Connection timed out');
      const classified = classifyError(error);
      
      expect(classified.class).toBe(1);
      expect(classified.code).toBe('network_timeout');
      expect(classified.message).toBe('ETIMEDOUT: Connection timed out');
    });

    test('classifies rate limit (429) as Class 1', () => {
      const error = new Error('HTTP 429: Too Many Requests');
      const classified = classifyError(error);
      
      expect(classified.class).toBe(1);
      expect(classified.code).toBe('network_timeout');
    });

    test('classifies DNS failure as Class 1', () => {
      const error = new Error('ENOTFOUND: DNS lookup failed');
      const classified = classifyError(error);
      
      expect(classified.class).toBe(1);
      expect(classified.code).toBe('network_timeout');
    });

    test('classifies SQLite BUSY as Class 2', () => {
      const error = new Error('SQLITE_BUSY: database is locked');
      const classified = classifyError(error);
      
      expect(classified.class).toBe(2);
      expect(classified.code).toBe('resource_contention');
    });

    test('classifies database locked as Class 2', () => {
      const error = new Error('database is locked');
      const classified = classifyError(error);
      
      expect(classified.class).toBe(2);
      expect(classified.code).toBe('resource_contention');
    });

    test('classifies Zod errors as Class 3', () => {
      const error = new Error('ZodError: Invalid input');
      const classified = classifyError(error);
      
      expect(classified.class).toBe(3);
      expect(classified.code).toBe('schema_validation');
    });

    test('classifies parse errors as Class 3', () => {
      const error = new Error('parse error: missing required field "name"');
      const classified = classifyError(error);
      
      expect(classified.class).toBe(3);
      expect(classified.code).toBe('schema_validation');
    });

    test('classifies unsupported platform as Class 4', () => {
      const error = new Error('unsupported platform: win32');
      const classified = classifyError(error);
      
      expect(classified.class).toBe(4);
      expect(classified.code).toBe('unsupported_env');
    });

    test('classifies missing binary (ENOENT) as Class 4', () => {
      const error = new Error('ENOENT: binary not found: /usr/bin/git');
      const classified = classifyError(error);
      
      expect(classified.class).toBe(4);
      expect(classified.code).toBe('unsupported_env');
    });

    test('classifies conflict as Class 5', () => {
      const error = new Error('conflict: parallel edit detected');
      const classified = classifyError(error);
      
      expect(classified.class).toBe(5);
      expect(classified.code).toBe('state_sync');
    });

    test('classifies divergence as Class 5', () => {
      const error = new Error('divergence: missing base state');
      const classified = classifyError(error);
      
      expect(classified.class).toBe(5);
      expect(classified.code).toBe('state_sync');
    });

    test('classifies loop detection as Class 6', () => {
      const error = new Error('loop detected: same tool called 3 times');
      const classified = classifyError(error);
      
      expect(classified.class).toBe(6);
      expect(classified.code).toBe('runaway_loop');
    });

    test('classifies repetition as Class 6', () => {
      const error = new Error('repetition: timeout exceeded');
      const classified = classifyError(error);
      
      expect(classified.class).toBe(6);
      expect(classified.code).toBe('runaway_loop');
    });

    test('classifies permission denied as Class 7', () => {
      const error = new Error('permission denied: cannot write to /etc');
      const classified = classifyError(error);
      
      expect(classified.class).toBe(7);
      expect(classified.code).toBe('permission_blocked');
    });

    test('classifies EACCES as Class 7', () => {
      const error = new Error('EACCES: filesystem access blocked');
      const classified = classifyError(error);
      
      expect(classified.class).toBe(7);
      expect(classified.code).toBe('permission_blocked');
    });

    test('classifies missing file (ENOENT) as Class 8', () => {
      const error = new Error('ENOENT: required file missing: config.json');
      const classified = classifyError(error);
      
      expect(classified.class).toBe(8);
      expect(classified.code).toBe('missing_info');
    });

    test('classifies ambiguous instruction as Class 8', () => {
      const error = new Error('ambiguous: unclear requirement');
      const classified = classifyError(error);
      
      expect(classified.class).toBe(8);
      expect(classified.code).toBe('missing_info');
    });

    test('classifies ToolResult with error', () => {
      const toolResult: ToolResult = {
        ok: false,
        error: {
          code: 'ETIMEDOUT',
          message: 'Connection timeout'
        }
      };
      
      const classified = classifyError(toolResult);
      
      expect(classified.class).toBe(1);
      expect(classified.code).toBe('network_timeout');
    });

    test('handles unknown errors with default classification', () => {
      const error = new Error('Something went completely wrong');
      const classified = classifyError(error);
      
      expect(classified.class).toBeGreaterThanOrEqual(1);
      expect(classified.class).toBeLessThanOrEqual(8);
    });
  });

  describe('Recovery Policy', () => {
    test('Class 1 (network_timeout) maps to retry action', () => {
      const errorClass: ErrorClass = {
        class: 1,
        code: 'network_timeout',
        message: 'Network timeout'
      };
      const context: RecoveryContext = {
        nodeId: 'node-1',
        attempts: 0,
        maxRetries: 3,
        backoffBase: 1000
      };
      
      const action = getRecoveryAction(errorClass, context);
      
      expect(action).toBe('retry');
    });

    test('Class 1 escalates to backoff after max retries', () => {
      const errorClass: ErrorClass = {
        class: 1,
        code: 'network_timeout',
        message: 'Network timeout'
      };
      const context: RecoveryContext = {
        nodeId: 'node-1',
        attempts: 3,
        maxRetries: 3,
        backoffBase: 1000
      };
      
      const action = getRecoveryAction(errorClass, context);
      
      expect(action).toBe('backoff');
    });

    test('Class 2 (resource_contention) maps to backoff action', () => {
      const errorClass: ErrorClass = {
        class: 2,
        code: 'resource_contention',
        message: 'Database locked'
      };
      const context: RecoveryContext = {
        nodeId: 'node-1',
        attempts: 0,
        maxRetries: 5,
        backoffBase: 100
      };
      
      const action = getRecoveryAction(errorClass, context);
      
      expect(action).toBe('backoff');
    });

    test('Class 2 escalates to abort after max retries (5)', () => {
      const errorClass: ErrorClass = {
        class: 2,
        code: 'resource_contention',
        message: 'Database locked'
      };
      const context: RecoveryContext = {
        nodeId: 'node-1',
        attempts: 5,
        maxRetries: 5,
        backoffBase: 100
      };
      
      const action = getRecoveryAction(errorClass, context);
      
      expect(action).toBe('abort');
    });

    test('Class 3 (schema_validation) maps to replan action', () => {
      const errorClass: ErrorClass = {
        class: 3,
        code: 'schema_validation',
        message: 'Validation failed'
      };
      const context: RecoveryContext = {
        nodeId: 'node-1',
        attempts: 0,
        maxRetries: 3,
        backoffBase: 1000
      };
      
      const action = getRecoveryAction(errorClass, context);
      
      expect(action).toBe('replan');
    });

    test('Class 4 (unsupported_env) maps to abort action', () => {
      const errorClass: ErrorClass = {
        class: 4,
        code: 'unsupported_env',
        message: 'Unsupported platform'
      };
      const context: RecoveryContext = {
        nodeId: 'node-1',
        attempts: 0,
        maxRetries: 3,
        backoffBase: 1000
      };
      
      const action = getRecoveryAction(errorClass, context);
      
      expect(action).toBe('abort');
    });

    test('Class 5 (state_sync) maps to replan action', () => {
      const errorClass: ErrorClass = {
        class: 5,
        code: 'state_sync',
        message: 'State divergence'
      };
      const context: RecoveryContext = {
        nodeId: 'node-1',
        attempts: 0,
        maxRetries: 3,
        backoffBase: 1000
      };
      
      const action = getRecoveryAction(errorClass, context);
      
      expect(action).toBe('replan');
    });

    test('Class 6 (runaway_loop) maps to abort action', () => {
      const errorClass: ErrorClass = {
        class: 6,
        code: 'runaway_loop',
        message: 'Loop detected'
      };
      const context: RecoveryContext = {
        nodeId: 'node-1',
        attempts: 0,
        maxRetries: 3,
        backoffBase: 1000
      };
      
      const action = getRecoveryAction(errorClass, context);
      
      expect(action).toBe('abort');
    });

    test('Class 7 (permission_blocked) maps to escalate action', () => {
      const errorClass: ErrorClass = {
        class: 7,
        code: 'permission_blocked',
        message: 'Permission denied'
      };
      const context: RecoveryContext = {
        nodeId: 'node-1',
        attempts: 0,
        maxRetries: 3,
        backoffBase: 1000
      };
      
      const action = getRecoveryAction(errorClass, context);
      
      expect(action).toBe('escalate');
    });

    test('Class 8 (missing_info) maps to escalate action', () => {
      const errorClass: ErrorClass = {
        class: 8,
        code: 'missing_info',
        message: 'Required file missing'
      };
      const context: RecoveryContext = {
        nodeId: 'node-1',
        attempts: 0,
        maxRetries: 3,
        backoffBase: 1000
      };
      
      const action = getRecoveryAction(errorClass, context);
      
      expect(action).toBe('escalate');
    });

    test('deterministic: same error class always produces same initial action', () => {
      const errorClass: ErrorClass = {
        class: 1,
        code: 'network_timeout',
        message: 'Network timeout'
      };
      const context: RecoveryContext = {
        nodeId: 'node-1',
        attempts: 0,
        maxRetries: 3,
        backoffBase: 1000
      };
      
      const action1 = getRecoveryAction(errorClass, context);
      const action2 = getRecoveryAction(errorClass, context);
      const action3 = getRecoveryAction(errorClass, context);
      
      expect(action1).toBe(action2);
      expect(action2).toBe(action3);
      expect(action1).toBe('retry');
    });
  });

  describe('Recovery Executor', () => {
    test('executes retry action successfully', async () => {
      const context: RecoveryContext = {
        nodeId: 'node-1',
        attempts: 0,
        maxRetries: 3,
        backoffBase: 1000
      };
      
      const result = await executeRecovery('retry', context);
      
      expect(result.ok).toBe(true);
      expect(result.action).toBe('retry');
      expect(result.nextState).toBe('READY');
    });

    test('executes backoff action with exponential delay', async () => {
      const context: RecoveryContext = {
        nodeId: 'node-1',
        attempts: 1,
        maxRetries: 3,
        backoffBase: 100
      };
      
      const startTime = Date.now();
      const result = await executeRecovery('backoff', context);
      const elapsed = Date.now() - startTime;
      
      expect(result.ok).toBe(true);
      expect(result.action).toBe('backoff');
      expect(result.delayMs).toBeGreaterThan(0);
      expect(elapsed).toBeGreaterThanOrEqual(result.delayMs! - 50);
    });

    test('backoff calculates exponential delay correctly', async () => {
      const baseDelay = 100;
      
      const context0: RecoveryContext = {
        nodeId: 'node-1',
        attempts: 0,
        maxRetries: 5,
        backoffBase: baseDelay
      };
      const result0 = await executeRecovery('backoff', context0);
      expect(result0.delayMs).toBeGreaterThanOrEqual(baseDelay);
      expect(result0.delayMs).toBeLessThan(baseDelay * 3);
      
      const context1: RecoveryContext = {
        nodeId: 'node-1',
        attempts: 1,
        maxRetries: 5,
        backoffBase: baseDelay
      };
      const result1 = await executeRecovery('backoff', context1);
      expect(result1.delayMs).toBeGreaterThanOrEqual(baseDelay * 2);
      expect(result1.delayMs).toBeLessThan(baseDelay * 6);
    });

    test('executes replan action', async () => {
      const context: RecoveryContext = {
        nodeId: 'node-1',
        attempts: 0,
        maxRetries: 3,
        backoffBase: 1000
      };
      
      const result = await executeRecovery('replan', context);
      
      expect(result.ok).toBe(true);
      expect(result.action).toBe('replan');
      expect(result.nextState).toBe('BLOCKED');
    });

    test('executes escalate action', async () => {
      const context: RecoveryContext = {
        nodeId: 'node-1',
        attempts: 0,
        maxRetries: 3,
        backoffBase: 1000
      };
      
      const result = await executeRecovery('escalate', context);
      
      expect(result.ok).toBe(true);
      expect(result.action).toBe('escalate');
      expect(result.nextState).toBe('PENDING_REVIEW');
    });

    test('executes abort action', async () => {
      const context: RecoveryContext = {
        nodeId: 'node-1',
        attempts: 0,
        maxRetries: 3,
        backoffBase: 1000
      };
      
      const result = await executeRecovery('abort', context);
      
      expect(result.ok).toBe(false);
      expect(result.action).toBe('abort');
      expect(result.nextState).toBe('ERROR');
    });
  });

  describe('End-to-End Recovery Flow', () => {
    test('network timeout: retry → backoff → abort', async () => {
      const error = new Error('ETIMEDOUT');
      const errorClass = classifyError(error);
      
      const context0: RecoveryContext = {
        nodeId: 'node-1',
        attempts: 0,
        maxRetries: 3,
        backoffBase: 1000
      };
      const action0 = getRecoveryAction(errorClass, context0);
      expect(action0).toBe('retry');
      
      const context1: RecoveryContext = { ...context0, attempts: 1 };
      const action1 = getRecoveryAction(errorClass, context1);
      expect(action1).toBe('retry');
      
      const context2: RecoveryContext = { ...context0, attempts: 2 };
      const action2 = getRecoveryAction(errorClass, context2);
      expect(action2).toBe('retry');
      
      const context3: RecoveryContext = { ...context0, attempts: 3 };
      const action3 = getRecoveryAction(errorClass, context3);
      expect(action3).toBe('backoff');
    });

    test('resource contention: backoff with bounded retries', async () => {
      const error = new Error('SQLITE_BUSY');
      const errorClass = classifyError(error);
      
      const context0: RecoveryContext = {
        nodeId: 'node-1',
        attempts: 0,
        maxRetries: 5,
        backoffBase: 100
      };
      const action0 = getRecoveryAction(errorClass, context0);
      expect(action0).toBe('backoff');
      
      const context4: RecoveryContext = { ...context0, attempts: 4 };
      const action4 = getRecoveryAction(errorClass, context4);
      expect(action4).toBe('backoff');
      
      const context5: RecoveryContext = { ...context0, attempts: 5 };
      const action5 = getRecoveryAction(errorClass, context5);
      expect(action5).toBe('abort');
    });

    test('validation error: immediate replan', async () => {
      const error = new Error('ZodError: Invalid schema');
      const errorClass = classifyError(error);
      
      const context: RecoveryContext = {
        nodeId: 'node-1',
        attempts: 0,
        maxRetries: 3,
        backoffBase: 1000
      };
      
      const action = getRecoveryAction(errorClass, context);
      expect(action).toBe('replan');
      
      const result = await executeRecovery(action, context);
      expect(result.ok).toBe(true);
      expect(result.nextState).toBe('BLOCKED');
    });

    test('permission denied: immediate escalate', async () => {
      const error = new Error('EACCES: Permission denied');
      const errorClass = classifyError(error);
      
      const context: RecoveryContext = {
        nodeId: 'node-1',
        attempts: 0,
        maxRetries: 3,
        backoffBase: 1000
      };
      
      const action = getRecoveryAction(errorClass, context);
      expect(action).toBe('escalate');
      
      const result = await executeRecovery(action, context);
      expect(result.ok).toBe(true);
      expect(result.nextState).toBe('PENDING_REVIEW');
    });
  });
});
