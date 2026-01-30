import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';
import { classifyError } from '../recovery/classifier.js';
import { getRecoveryAction } from '../recovery/policy.js';
import { executeRecovery } from '../recovery/executor.js';
import { logEvent, getEventLog } from '../observability/logger.js';
import { replayFromLog } from '../persistence/replay.js';
import type { RecoveryContext, ErrorClass } from '../recovery/types.js';
import type { EventLogEntry } from '../contracts/event.schema.js';
import {
  injectNetworkTimeout,
  injectRateLimit,
  injectResourceContention,
  injectSchemaValidation,
  injectUnsupportedEnv,
  injectMissingBinary,
  injectStateSyncDivergence,
  injectRunawayLoop,
  injectPermissionBlocked,
  injectEACCES,
  injectMissingInfo,
  LoopDetector,
  StateSyncTracker
} from './failure-harness.js';

describe('Failure Injection E2E Demos', () => {
  let tempDir: string;
  let logPath: string;
  let runId: string;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'patchmatch-failure-demos-'));
    logPath = path.join(tempDir, 'events.jsonl');
    runId = `run-${Date.now()}`;
  });

  afterEach(async () => {
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  async function logStateTransition(
    nodeId: string,
    fromState: string,
    toState: string,
    errorClass?: ErrorClass,
    action?: string
  ): Promise<void> {
    const event: EventLogEntry = {
      eventId: `evt-${Date.now()}-${Math.random()}`,
      ts: new Date().toISOString(),
      runId,
      nodeId,
      eventType: 'state_transition',
      payload: {
        from: fromState,
        to: toState,
        errorClass: errorClass?.code,
        recoveryAction: action
      },
      capturedInputs: {
        clock: new Date().toISOString(),
        seed: 42,
        toolVersion: '1.0.0'
      },
      version: 'v1'
    };
    await logEvent(logPath, event);
  }

  describe('F1: Network Timeout', () => {
    test('should classify network timeout correctly', () => {
      const error = injectNetworkTimeout(5000);
      const errorClass = classifyError(error);

      expect(errorClass.class).toBe(1);
      expect(errorClass.code).toBe('network_timeout');
      expect(errorClass.message).toContain('ETIMEDOUT');
    });

    test('should retry initially, then backoff after max retries', async () => {
      const nodeId = 'node-network-1';
      const error = injectNetworkTimeout(5000);
      const errorClass = classifyError(error);

      await logStateTransition(nodeId, 'READY', 'ERROR', errorClass);

      const context0: RecoveryContext = {
        nodeId,
        attempts: 0,
        maxRetries: 3,
        backoffBase: 100
      };
      const action0 = getRecoveryAction(errorClass, context0);
      expect(action0).toBe('retry');

      const result0 = await executeRecovery(action0, context0);
      expect(result0.ok).toBe(true);
      expect(result0.nextState).toBe('READY');
      await logStateTransition(nodeId, 'ERROR', 'READY', errorClass, action0);

      const context3: RecoveryContext = { ...context0, attempts: 3 };
      const action3 = getRecoveryAction(errorClass, context3);
      expect(action3).toBe('backoff');

      const result3 = await executeRecovery(action3, context3);
      expect(result3.ok).toBe(true);
      expect(result3.delayMs).toBeGreaterThan(0);
      await logStateTransition(nodeId, 'ERROR', 'READY', errorClass, action3);

      const events = await getEventLog(logPath, { nodeId });
      expect(events.length).toBeGreaterThanOrEqual(3);
    });

    test('should handle rate limit (429) as network timeout', () => {
      const error = injectRateLimit();
      const errorClass = classifyError(error);

      expect(errorClass.class).toBe(1);
      expect(errorClass.code).toBe('network_timeout');
    });

    test('replay should produce deterministic state', async () => {
      const nodeId = 'node-network-replay';
      const error = injectNetworkTimeout(3000);
      const errorClass = classifyError(error);

      await logStateTransition(nodeId, 'READY', 'ERROR', errorClass);

      const context: RecoveryContext = {
        nodeId,
        attempts: 0,
        maxRetries: 3,
        backoffBase: 100
      };
      const action = getRecoveryAction(errorClass, context);
      await executeRecovery(action, context);
      await logStateTransition(nodeId, 'ERROR', 'READY', errorClass, action);

      const replayResult = await replayFromLog(logPath);
      expect(replayResult.success).toBe(true);
      expect(replayResult.finalState[nodeId]).toBe('READY');
      expect(replayResult.events.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('F2: Resource Contention', () => {
    test('should classify SQLite BUSY correctly', () => {
      const error = injectResourceContention();
      const errorClass = classifyError(error);

      expect(errorClass.class).toBe(2);
      expect(errorClass.code).toBe('resource_contention');
      expect(errorClass.message).toContain('SQLITE_BUSY');
    });

    test('should backoff initially, then abort after 5 retries', async () => {
      const nodeId = 'node-contention-1';
      const error = injectResourceContention();
      const errorClass = classifyError(error);

      await logStateTransition(nodeId, 'READY', 'ERROR', errorClass);

      const context0: RecoveryContext = {
        nodeId,
        attempts: 0,
        maxRetries: 5,
        backoffBase: 50
      };
      const action0 = getRecoveryAction(errorClass, context0);
      expect(action0).toBe('backoff');

      const result0 = await executeRecovery(action0, context0);
      expect(result0.ok).toBe(true);
      expect(result0.delayMs).toBeGreaterThan(0);
      await logStateTransition(nodeId, 'ERROR', 'READY', errorClass, action0);

      const context5: RecoveryContext = { ...context0, attempts: 5 };
      const action5 = getRecoveryAction(errorClass, context5);
      expect(action5).toBe('abort');

      const result5 = await executeRecovery(action5, context5);
      expect(result5.ok).toBe(false);
      expect(result5.nextState).toBe('ERROR');
      await logStateTransition(nodeId, 'ERROR', 'ERROR', errorClass, action5);

      const events = await getEventLog(logPath, { nodeId });
      expect(events.length).toBeGreaterThanOrEqual(3);
    });

    test('replay should be deterministic', async () => {
      const nodeId = 'node-contention-replay';
      const error = injectResourceContention();
      const errorClass = classifyError(error);

      await logStateTransition(nodeId, 'READY', 'ERROR', errorClass);

      const context: RecoveryContext = {
        nodeId,
        attempts: 2,
        maxRetries: 5,
        backoffBase: 50
      };
      const action = getRecoveryAction(errorClass, context);
      await executeRecovery(action, context);
      await logStateTransition(nodeId, 'ERROR', 'READY', errorClass, action);

      const replayResult = await replayFromLog(logPath);
      expect(replayResult.success).toBe(true);
      expect(replayResult.finalState[nodeId]).toBe('READY');
    });
  });

  describe('F3: Schema Validation', () => {
    test('should classify validation errors correctly', () => {
      const toolResult = injectSchemaValidation('username');
      const errorClass = classifyError(toolResult);

      expect(errorClass.class).toBe(3);
      expect(errorClass.code).toBe('schema_validation');
      expect(errorClass.message).toContain('ZodError');
    });

    test('should trigger immediate replan', async () => {
      const nodeId = 'node-validation-1';
      const toolResult = injectSchemaValidation('email');
      const errorClass = classifyError(toolResult);

      await logStateTransition(nodeId, 'RUNNING', 'ERROR', errorClass);

      const context: RecoveryContext = {
        nodeId,
        attempts: 0,
        maxRetries: 3,
        backoffBase: 1000
      };
      const action = getRecoveryAction(errorClass, context);
      expect(action).toBe('replan');

      const result = await executeRecovery(action, context);
      expect(result.ok).toBe(true);
      expect(result.nextState).toBe('BLOCKED');
      await logStateTransition(nodeId, 'ERROR', 'BLOCKED', errorClass, action);

      const events = await getEventLog(logPath, { nodeId });
      expect(events.length).toBe(2);
      expect(events[1].payload).toHaveProperty('recoveryAction', 'replan');
    });

    test('replay should be deterministic', async () => {
      const nodeId = 'node-validation-replay';
      const toolResult = injectSchemaValidation('password');
      const errorClass = classifyError(toolResult);

      await logStateTransition(nodeId, 'RUNNING', 'ERROR', errorClass);

      const context: RecoveryContext = {
        nodeId,
        attempts: 0,
        maxRetries: 3,
        backoffBase: 1000
      };
      const action = getRecoveryAction(errorClass, context);
      await executeRecovery(action, context);
      await logStateTransition(nodeId, 'ERROR', 'BLOCKED', errorClass, action);

      const replayResult = await replayFromLog(logPath);
      expect(replayResult.success).toBe(true);
      expect(replayResult.finalState[nodeId]).toBe('BLOCKED');
    });
  });

  describe('F4: Unsupported Environment', () => {
    test('should classify unsupported platform correctly', () => {
      const error = injectUnsupportedEnv('win32');
      const errorClass = classifyError(error);

      expect(errorClass.class).toBe(4);
      expect(errorClass.code).toBe('unsupported_env');
      expect(errorClass.message).toContain('unsupported platform');
    });

    test('should classify missing binary correctly', () => {
      const error = injectMissingBinary('/usr/bin/git');
      const errorClass = classifyError(error);

      expect(errorClass.class).toBe(4);
      expect(errorClass.code).toBe('unsupported_env');
      expect(errorClass.message).toContain('ENOENT');
      expect(errorClass.message).toContain('binary');
    });

    test('should trigger immediate abort', async () => {
      const nodeId = 'node-unsupported-1';
      const error = injectUnsupportedEnv('darwin-arm64');
      const errorClass = classifyError(error);

      await logStateTransition(nodeId, 'READY', 'ERROR', errorClass);

      const context: RecoveryContext = {
        nodeId,
        attempts: 0,
        maxRetries: 3,
        backoffBase: 1000
      };
      const action = getRecoveryAction(errorClass, context);
      expect(action).toBe('abort');

      const result = await executeRecovery(action, context);
      expect(result.ok).toBe(false);
      expect(result.nextState).toBe('ERROR');
      await logStateTransition(nodeId, 'ERROR', 'ERROR', errorClass, action);

      const events = await getEventLog(logPath, { nodeId });
      expect(events.length).toBe(2);
      expect(events[1].payload).toHaveProperty('recoveryAction', 'abort');
    });

    test('replay should be deterministic', async () => {
      const nodeId = 'node-unsupported-replay';
      const error = injectMissingBinary('/bin/unsupported-tool');
      const errorClass = classifyError(error);

      await logStateTransition(nodeId, 'READY', 'ERROR', errorClass);

      const context: RecoveryContext = {
        nodeId,
        attempts: 0,
        maxRetries: 3,
        backoffBase: 1000
      };
      const action = getRecoveryAction(errorClass, context);
      await executeRecovery(action, context);
      await logStateTransition(nodeId, 'ERROR', 'ERROR', errorClass, action);

      const replayResult = await replayFromLog(logPath);
      expect(replayResult.success).toBe(true);
      expect(replayResult.finalState[nodeId]).toBe('ERROR');
    });
  });

  describe('F5: State Sync Divergence', () => {
    test('should classify state conflict correctly', () => {
      const error = injectStateSyncDivergence();
      const errorClass = classifyError(error);

      expect(errorClass.class).toBe(5);
      expect(errorClass.code).toBe('state_sync');
      expect(errorClass.message).toContain('conflict');
    });

    test('should detect divergence with StateSyncTracker', () => {
      const tracker = new StateSyncTracker();
      tracker.setState('node-1', 'running');

      expect(() => {
        tracker.detectConflict('node-1', 'running', 'completed');
      }).toThrow('conflict');
    });

    test('should trigger immediate replan', async () => {
      const nodeId = 'node-statesync-1';
      const error = injectStateSyncDivergence();
      const errorClass = classifyError(error);

      await logStateTransition(nodeId, 'RUNNING', 'ERROR', errorClass);

      const context: RecoveryContext = {
        nodeId,
        attempts: 0,
        maxRetries: 3,
        backoffBase: 1000
      };
      const action = getRecoveryAction(errorClass, context);
      expect(action).toBe('replan');

      const result = await executeRecovery(action, context);
      expect(result.ok).toBe(true);
      expect(result.nextState).toBe('BLOCKED');
      await logStateTransition(nodeId, 'ERROR', 'BLOCKED', errorClass, action);

      const events = await getEventLog(logPath, { nodeId });
      expect(events.length).toBe(2);
      expect(events[1].payload).toHaveProperty('recoveryAction', 'replan');
    });

    test('replay should be deterministic', async () => {
      const nodeId = 'node-statesync-replay';
      const error = injectStateSyncDivergence();
      const errorClass = classifyError(error);

      await logStateTransition(nodeId, 'RUNNING', 'ERROR', errorClass);

      const context: RecoveryContext = {
        nodeId,
        attempts: 0,
        maxRetries: 3,
        backoffBase: 1000
      };
      const action = getRecoveryAction(errorClass, context);
      await executeRecovery(action, context);
      await logStateTransition(nodeId, 'ERROR', 'BLOCKED', errorClass, action);

      const replayResult = await replayFromLog(logPath);
      expect(replayResult.success).toBe(true);
      expect(replayResult.finalState[nodeId]).toBe('BLOCKED');
    });
  });

  describe('F6: Runaway Loop', () => {
    test('should classify loop detection correctly', () => {
      const error = injectRunawayLoop(5);
      const errorClass = classifyError(error);

      expect(errorClass.class).toBe(6);
      expect(errorClass.code).toBe('runaway_loop');
      expect(errorClass.message).toContain('loop detected');
    });

    test('should detect loops with LoopDetector', () => {
      const detector = new LoopDetector(3);

      expect(() => {
        detector.recordCall('tool1', 'params1');
        detector.recordCall('tool1', 'params1');
        detector.recordCall('tool1', 'params1');
        detector.recordCall('tool1', 'params1');
      }).toThrow('loop detected');
    });

    test('should trigger immediate abort', async () => {
      const nodeId = 'node-loop-1';
      const error = injectRunawayLoop(4);
      const errorClass = classifyError(error);

      await logStateTransition(nodeId, 'RUNNING', 'ERROR', errorClass);

      const context: RecoveryContext = {
        nodeId,
        attempts: 0,
        maxRetries: 3,
        backoffBase: 1000
      };
      const action = getRecoveryAction(errorClass, context);
      expect(action).toBe('abort');

      const result = await executeRecovery(action, context);
      expect(result.ok).toBe(false);
      expect(result.nextState).toBe('ERROR');
      await logStateTransition(nodeId, 'ERROR', 'ERROR', errorClass, action);

      const events = await getEventLog(logPath, { nodeId });
      expect(events.length).toBe(2);
      expect(events[1].payload).toHaveProperty('recoveryAction', 'abort');
    });

    test('replay should be deterministic', async () => {
      const nodeId = 'node-loop-replay';
      const error = injectRunawayLoop(6);
      const errorClass = classifyError(error);

      await logStateTransition(nodeId, 'RUNNING', 'ERROR', errorClass);

      const context: RecoveryContext = {
        nodeId,
        attempts: 0,
        maxRetries: 3,
        backoffBase: 1000
      };
      const action = getRecoveryAction(errorClass, context);
      await executeRecovery(action, context);
      await logStateTransition(nodeId, 'ERROR', 'ERROR', errorClass, action);

      const replayResult = await replayFromLog(logPath);
      expect(replayResult.success).toBe(true);
      expect(replayResult.finalState[nodeId]).toBe('ERROR');
    });
  });

  describe('F7: Permission Blocked', () => {
    test('should classify permission denied correctly', () => {
      const error = injectPermissionBlocked('/etc/shadow');
      const errorClass = classifyError(error);

      expect(errorClass.class).toBe(7);
      expect(errorClass.code).toBe('permission_blocked');
      expect(errorClass.message).toContain('permission denied');
    });

    test('should classify EACCES correctly', () => {
      const error = injectEACCES('write');
      const errorClass = classifyError(error);

      expect(errorClass.class).toBe(7);
      expect(errorClass.code).toBe('permission_blocked');
      expect(errorClass.message).toContain('EACCES');
    });

    test('should trigger immediate escalate', async () => {
      const nodeId = 'node-permission-1';
      const error = injectPermissionBlocked('/protected/file');
      const errorClass = classifyError(error);

      await logStateTransition(nodeId, 'READY', 'ERROR', errorClass);

      const context: RecoveryContext = {
        nodeId,
        attempts: 0,
        maxRetries: 3,
        backoffBase: 1000
      };
      const action = getRecoveryAction(errorClass, context);
      expect(action).toBe('escalate');

      const result = await executeRecovery(action, context);
      expect(result.ok).toBe(true);
      expect(result.nextState).toBe('PENDING_REVIEW');
      await logStateTransition(nodeId, 'ERROR', 'PENDING_REVIEW', errorClass, action);

      const events = await getEventLog(logPath, { nodeId });
      expect(events.length).toBe(2);
      expect(events[1].payload).toHaveProperty('recoveryAction', 'escalate');
    });

    test('replay should be deterministic', async () => {
      const nodeId = 'node-permission-replay';
      const error = injectEACCES('execute');
      const errorClass = classifyError(error);

      await logStateTransition(nodeId, 'READY', 'ERROR', errorClass);

      const context: RecoveryContext = {
        nodeId,
        attempts: 0,
        maxRetries: 3,
        backoffBase: 1000
      };
      const action = getRecoveryAction(errorClass, context);
      await executeRecovery(action, context);
      await logStateTransition(nodeId, 'ERROR', 'PENDING_REVIEW', errorClass, action);

      const replayResult = await replayFromLog(logPath);
      expect(replayResult.success).toBe(true);
      expect(replayResult.finalState[nodeId]).toBe('PENDING_REVIEW');
    });
  });

  describe('F8: Missing Info', () => {
    test('should classify missing file correctly', () => {
      const error = injectMissingInfo('config.json');
      const errorClass = classifyError(error);

      expect(errorClass.class).toBe(8);
      expect(errorClass.code).toBe('missing_info');
      expect(errorClass.message).toContain('ENOENT');
      expect(errorClass.message).toContain('required file');
    });

    test('should trigger immediate escalate', async () => {
      const nodeId = 'node-missing-1';
      const error = injectMissingInfo('settings.yaml');
      const errorClass = classifyError(error);

      await logStateTransition(nodeId, 'READY', 'ERROR', errorClass);

      const context: RecoveryContext = {
        nodeId,
        attempts: 0,
        maxRetries: 3,
        backoffBase: 1000
      };
      const action = getRecoveryAction(errorClass, context);
      expect(action).toBe('escalate');

      const result = await executeRecovery(action, context);
      expect(result.ok).toBe(true);
      expect(result.nextState).toBe('PENDING_REVIEW');
      await logStateTransition(nodeId, 'ERROR', 'PENDING_REVIEW', errorClass, action);

      const events = await getEventLog(logPath, { nodeId });
      expect(events.length).toBe(2);
      expect(events[1].payload).toHaveProperty('recoveryAction', 'escalate');
    });

    test('replay should be deterministic', async () => {
      const nodeId = 'node-missing-replay';
      const error = injectMissingInfo('data.db');
      const errorClass = classifyError(error);

      await logStateTransition(nodeId, 'READY', 'ERROR', errorClass);

      const context: RecoveryContext = {
        nodeId,
        attempts: 0,
        maxRetries: 3,
        backoffBase: 1000
      };
      const action = getRecoveryAction(errorClass, context);
      await executeRecovery(action, context);
      await logStateTransition(nodeId, 'ERROR', 'PENDING_REVIEW', errorClass, action);

      const replayResult = await replayFromLog(logPath);
      expect(replayResult.success).toBe(true);
      expect(replayResult.finalState[nodeId]).toBe('PENDING_REVIEW');
    });
  });

  describe('Complete Recovery Cycles', () => {
    test('F1: Full retry cycle with escalation', async () => {
      const nodeId = 'node-f1-full';
      const error = injectNetworkTimeout(10000);
      const errorClass = classifyError(error);

      await logStateTransition(nodeId, 'READY', 'ERROR', errorClass);

      for (let attempt = 0; attempt <= 3; attempt++) {
        const context: RecoveryContext = {
          nodeId,
          attempts: attempt,
          maxRetries: 3,
          backoffBase: 100
        };
        const action = getRecoveryAction(errorClass, context);
        await executeRecovery(action, context);
        await logStateTransition(nodeId, 'ERROR', 'READY', errorClass, action);
      }

      const events = await getEventLog(logPath, { nodeId });
      expect(events.length).toBe(5);

      const replayResult = await replayFromLog(logPath);
      expect(replayResult.success).toBe(true);
      expect(replayResult.finalState[nodeId]).toBe('READY');
    });

    test('F2: Bounded backoff with abort', async () => {
      const nodeId = 'node-f2-full';
      const error = injectResourceContention();
      const errorClass = classifyError(error);

      await logStateTransition(nodeId, 'READY', 'ERROR', errorClass);

      for (let attempt = 0; attempt <= 5; attempt++) {
        const context: RecoveryContext = {
          nodeId,
          attempts: attempt,
          maxRetries: 5,
          backoffBase: 50
        };
        const action = getRecoveryAction(errorClass, context);
        const result = await executeRecovery(action, context);
        await logStateTransition(
          nodeId,
          'ERROR',
          result.nextState!,
          errorClass,
          action
        );
      }

      const events = await getEventLog(logPath, { nodeId });
      expect(events.length).toBe(7);

      const lastEvent = events[events.length - 1];
      expect(lastEvent.payload).toHaveProperty('recoveryAction', 'abort');

      const replayResult = await replayFromLog(logPath);
      expect(replayResult.success).toBe(true);
      expect(replayResult.finalState[nodeId]).toBe('ERROR');
    });

    test('All 8 failure classes in one scenario', async () => {
      const failures = [
        { class: 1, error: injectNetworkTimeout(1000), expectedAction: 'retry' },
        { class: 2, error: injectResourceContention(), expectedAction: 'backoff' },
        { class: 3, error: injectSchemaValidation('field'), expectedAction: 'replan' },
        { class: 4, error: injectUnsupportedEnv('test'), expectedAction: 'abort' },
        { class: 5, error: injectStateSyncDivergence(), expectedAction: 'replan' },
        { class: 6, error: injectRunawayLoop(5), expectedAction: 'abort' },
        { class: 7, error: injectPermissionBlocked('/test'), expectedAction: 'escalate' },
        { class: 8, error: injectMissingInfo('test.json'), expectedAction: 'escalate' }
      ];

      for (const failure of failures) {
        const nodeId = `node-f${failure.class}`;
        const errorClass = classifyError(failure.error);

        expect(errorClass.class).toBe(failure.class);

        await logStateTransition(nodeId, 'READY', 'ERROR', errorClass);

        const context: RecoveryContext = {
          nodeId,
          attempts: 0,
          maxRetries: 3,
          backoffBase: 100
        };
        const action = getRecoveryAction(errorClass, context);
        expect(action).toBe(failure.expectedAction);

        await executeRecovery(action, context);
        await logStateTransition(nodeId, 'ERROR', 'RECOVERED', errorClass, action);
      }

      const allEvents = await getEventLog(logPath, {});
      expect(allEvents.length).toBe(16);

      const replayResult = await replayFromLog(logPath);
      expect(replayResult.success).toBe(true);
      expect(Object.keys(replayResult.finalState).length).toBe(8);
    });
  });
});
