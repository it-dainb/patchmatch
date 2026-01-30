import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';
import crypto from 'crypto';
import { logEvent, getEventLog } from '../../observability/logger.js';
import { replayFromLog } from '../../persistence/replay.js';
import { classifyError } from '../../recovery/classifier.js';
import { getRecoveryAction } from '../../recovery/policy.js';
import { executeRecovery } from '../../recovery/executor.js';
import type { RecoveryContext } from '../../recovery/types.js';
import type { EventLogEntry } from '../../contracts/event.schema.js';
import {
  injectNetworkTimeout,
  injectResourceContention,
  injectSchemaValidation,
  injectPermissionBlocked,
  injectMissingInfo
} from '../failure-harness.js';

interface StateSnapshot {
  nodeId: string;
  state: string;
  timestamp: string;
  hash: string;
}

class DeterministicStateMachine {
  private state: Map<string, string> = new Map();
  private logPath: string;
  private runId: string;
  private snapshots: StateSnapshot[] = [];

  constructor(logPath: string, runId: string) {
    this.logPath = logPath;
    this.runId = runId;
  }

  async transition(nodeId: string, fromState: string, toState: string): Promise<void> {
    this.state.set(nodeId, toState);

    const event: EventLogEntry = {
      eventId: `evt-${Date.now()}-${Math.random()}`,
      ts: new Date().toISOString(),
      runId: this.runId,
      nodeId,
      eventType: 'state_transition',
      payload: { from: fromState, to: toState },
      capturedInputs: {
        clock: new Date().toISOString(),
        seed: 42,
        toolVersion: '1.0.0'
      },
      version: 'v1'
    };

    await logEvent(this.logPath, event);

    this.captureSnapshot(nodeId, toState);
  }

  async handleError(nodeId: string, error: Error): Promise<void> {
    const errorClass = classifyError(error);

    const context: RecoveryContext = {
      nodeId,
      attempts: 0,
      maxRetries: 3,
      backoffBase: 100
    };

    const action = getRecoveryAction(errorClass, context);
    await executeRecovery(action, context);

    const event: EventLogEntry = {
      eventId: `evt-${Date.now()}-${Math.random()}`,
      ts: new Date().toISOString(),
      runId: this.runId,
      nodeId,
      eventType: 'error',
      payload: {
        errorClass: errorClass.code,
        action,
        message: error.message
      },
      capturedInputs: {
        clock: new Date().toISOString(),
        seed: 42,
        toolVersion: '1.0.0'
      },
      version: 'v1'
    };

    await logEvent(this.logPath, event);
  }

  getState(nodeId: string): string | undefined {
    return this.state.get(nodeId);
  }

  getStateHash(): string {
    const stateArray = Array.from(this.state.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    const stateString = JSON.stringify(stateArray);
    return crypto.createHash('sha256').update(stateString).digest('hex');
  }

  getSnapshots(): StateSnapshot[] {
    return this.snapshots;
  }

  private captureSnapshot(nodeId: string, state: string): void {
    this.snapshots.push({
      nodeId,
      state,
      timestamp: new Date().toISOString(),
      hash: this.getStateHash()
    });
  }
}

describe('E2E: Replay Verification', () => {
  let tempDir: string;
  let logPath: string;
  let runId: string;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'patchmatch-replay-'));
    logPath = path.join(tempDir, 'events.jsonl');
    runId = `run-${Date.now()}`;
  });

  afterEach(async () => {
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  test('replay produces identical state for simple transitions', async () => {
    const sm1 = new DeterministicStateMachine(logPath, runId);

    await sm1.transition('node-1', 'pending', 'ready');
    await sm1.transition('node-1', 'ready', 'running');
    await sm1.transition('node-1', 'running', 'completed');

    const hash1 = sm1.getStateHash();

    const replayResult = await replayFromLog(logPath);

    expect(replayResult.success).toBe(true);
    expect(replayResult.finalState['node-1']).toBe('completed');

    const sm2 = new DeterministicStateMachine(logPath, `${runId}-replay`);
    for (const event of replayResult.events) {
      if (event.eventType === 'state_transition') {
        const { from, to } = event.payload as { from: string; to: string };
        sm2['state'].set(event.nodeId, to);
      }
    }

    const hash2 = sm2.getStateHash();
    expect(hash2).toBe(hash1);
  });

  test('replay is deterministic across multiple runs', async () => {
    const sm = new DeterministicStateMachine(logPath, runId);

    await sm.transition('node-a', 'pending', 'ready');
    await sm.transition('node-b', 'pending', 'ready');
    await sm.transition('node-a', 'ready', 'completed');
    await sm.transition('node-b', 'ready', 'completed');

    const originalHash = sm.getStateHash();

    const replay1 = await replayFromLog(logPath);
    const replay2 = await replayFromLog(logPath);
    const replay3 = await replayFromLog(logPath);

    expect(replay1.finalState).toEqual(replay2.finalState);
    expect(replay2.finalState).toEqual(replay3.finalState);

    const hash1 = crypto.createHash('sha256')
      .update(JSON.stringify(replay1.finalState))
      .digest('hex');
    const hash2 = crypto.createHash('sha256')
      .update(JSON.stringify(replay2.finalState))
      .digest('hex');
    const hash3 = crypto.createHash('sha256')
      .update(JSON.stringify(replay3.finalState))
      .digest('hex');

    expect(hash1).toBe(hash2);
    expect(hash2).toBe(hash3);
  });

  test('replay with network timeout failure', async () => {
    const sm = new DeterministicStateMachine(logPath, runId);

    await sm.transition('node-1', 'pending', 'ready');
    await sm.transition('node-1', 'ready', 'running');

    const error = injectNetworkTimeout(5000);
    await sm.handleError('node-1', error);

    await sm.transition('node-1', 'running', 'error');
    await sm.transition('node-1', 'error', 'ready');

    const originalHash = sm.getStateHash();

    const replayResult = await replayFromLog(logPath);

    expect(replayResult.success).toBe(true);
    expect(replayResult.finalState['node-1']).toBe('ready');

    const errorEvents = await getEventLog(logPath, { eventType: 'error' });
    expect(errorEvents.length).toBe(1);
    expect(errorEvents[0].payload).toHaveProperty('errorClass', 'network_timeout');
  });

  test('replay with resource contention', async () => {
    const sm = new DeterministicStateMachine(logPath, runId);

    await sm.transition('db-node', 'pending', 'ready');

    const error = injectResourceContention();
    await sm.handleError('db-node', error);

    await sm.transition('db-node', 'ready', 'error');
    await sm.transition('db-node', 'error', 'ready');

    const replayResult = await replayFromLog(logPath);

    expect(replayResult.success).toBe(true);
    expect(replayResult.finalState['db-node']).toBe('ready');

    const errorEvents = await getEventLog(logPath, { eventType: 'error' });
    expect(errorEvents.length).toBe(1);
    expect(errorEvents[0].payload).toHaveProperty('errorClass', 'resource_contention');
    expect(errorEvents[0].payload).toHaveProperty('action', 'backoff');
  });

  test('replay with validation failure and replan', async () => {
    const sm = new DeterministicStateMachine(logPath, runId);

    await sm.transition('node-1', 'pending', 'ready');
    await sm.transition('node-1', 'ready', 'running');

    const toolResult = injectSchemaValidation('username');
    const error = new Error(toolResult.error!.message);
    await sm.handleError('node-1', error);

    await sm.transition('node-1', 'running', 'blocked');

    const replayResult = await replayFromLog(logPath);

    expect(replayResult.success).toBe(true);
    expect(replayResult.finalState['node-1']).toBe('blocked');

    const errorEvents = await getEventLog(logPath, { eventType: 'error' });
    expect(errorEvents.length).toBe(1);
    expect(errorEvents[0].payload).toHaveProperty('action', 'replan');
  });

  test('replay with permission escalation', async () => {
    const sm = new DeterministicStateMachine(logPath, runId);

    await sm.transition('secure-node', 'pending', 'ready');

    const error = injectPermissionBlocked('/etc/shadow');
    await sm.handleError('secure-node', error);

    await sm.transition('secure-node', 'ready', 'pending_review');

    const replayResult = await replayFromLog(logPath);

    expect(replayResult.success).toBe(true);
    expect(replayResult.finalState['secure-node']).toBe('pending_review');

    const errorEvents = await getEventLog(logPath, { eventType: 'error' });
    expect(errorEvents.length).toBe(1);
    expect(errorEvents[0].payload).toHaveProperty('errorClass', 'permission_blocked');
    expect(errorEvents[0].payload).toHaveProperty('action', 'escalate');
  });

  test('replay complex multi-node scenario', async () => {
    const sm = new DeterministicStateMachine(logPath, runId);

    await sm.transition('node-1', 'pending', 'ready');
    await sm.transition('node-1', 'ready', 'running');
    await sm.transition('node-1', 'running', 'completed');

    await sm.transition('node-2', 'pending', 'ready');

    const error2 = injectNetworkTimeout(3000);
    await sm.handleError('node-2', error2);

    await sm.transition('node-2', 'ready', 'error');
    await sm.transition('node-2', 'error', 'ready');
    await sm.transition('node-2', 'ready', 'running');
    await sm.transition('node-2', 'running', 'completed');

    await sm.transition('node-3', 'pending', 'ready');
    await sm.transition('node-3', 'ready', 'running');

    const error3 = injectPermissionBlocked('/critical');
    await sm.handleError('node-3', error3);

    await sm.transition('node-3', 'running', 'pending_review');

    const originalHash = sm.getStateHash();
    const originalSnapshots = sm.getSnapshots();

    const replayResult = await replayFromLog(logPath);

    expect(replayResult.success).toBe(true);
    expect(replayResult.finalState['node-1']).toBe('completed');
    expect(replayResult.finalState['node-2']).toBe('completed');
    expect(replayResult.finalState['node-3']).toBe('pending_review');

    const sm2 = new DeterministicStateMachine(logPath, `${runId}-replay`);
    for (const event of replayResult.events) {
      if (event.eventType === 'state_transition') {
        const { to } = event.payload as { to: string };
        sm2['state'].set(event.nodeId, to);
      }
    }

    const replayHash = sm2.getStateHash();
    expect(replayHash).toBe(originalHash);

    expect(originalSnapshots.length).toBeGreaterThan(0);
  });

  test('replay verifies event order preservation', async () => {
    const sm = new DeterministicStateMachine(logPath, runId);

    const transitions = [
      { node: 'node-1', from: 'pending', to: 'ready' },
      { node: 'node-2', from: 'pending', to: 'ready' },
      { node: 'node-1', from: 'ready', to: 'running' },
      { node: 'node-2', from: 'ready', to: 'running' },
      { node: 'node-1', from: 'running', to: 'completed' },
      { node: 'node-2', from: 'running', to: 'completed' }
    ];

    for (const t of transitions) {
      await sm.transition(t.node, t.from, t.to);
    }

    const events = await getEventLog(logPath, {});

    expect(events.length).toBe(6);

    for (let i = 1; i < events.length; i++) {
      const prev = new Date(events[i - 1].ts).getTime();
      const curr = new Date(events[i].ts).getTime();
      expect(curr).toBeGreaterThanOrEqual(prev);
    }

    const replayResult = await replayFromLog(logPath);

    expect(replayResult.events.length).toBe(events.length);

    for (let i = 0; i < events.length; i++) {
      expect(replayResult.events[i].eventId).toBe(events[i].eventId);
      expect(replayResult.events[i].nodeId).toBe(events[i].nodeId);
    }
  });

  test('replay handles empty log gracefully', async () => {
    const emptyLogPath = path.join(tempDir, 'empty.jsonl');

    const replayResult = await replayFromLog(emptyLogPath);

    expect(replayResult.success).toBe(true);
    expect(replayResult.events).toEqual([]);
    expect(replayResult.finalState).toEqual({});
  });

  test('state hashing is deterministic', async () => {
    const sm1 = new DeterministicStateMachine(logPath, runId);
    sm1['state'].set('node-a', 'completed');
    sm1['state'].set('node-b', 'running');
    sm1['state'].set('node-c', 'ready');

    const hash1 = sm1.getStateHash();

    const sm2 = new DeterministicStateMachine(logPath, `${runId}-2`);
    sm2['state'].set('node-a', 'completed');
    sm2['state'].set('node-b', 'running');
    sm2['state'].set('node-c', 'ready');

    const hash2 = sm2.getStateHash();

    expect(hash2).toBe(hash1);

    const sm3 = new DeterministicStateMachine(logPath, `${runId}-3`);
    sm3['state'].set('node-c', 'ready');
    sm3['state'].set('node-b', 'running');
    sm3['state'].set('node-a', 'completed');

    const hash3 = sm3.getStateHash();

    expect(hash3).toBe(hash1);
  });

  test('replay with all 8 failure classes', async () => {
    const sm = new DeterministicStateMachine(logPath, runId);

    const failures = [
      { nodeId: 'f1', error: injectNetworkTimeout(1000) },
      { nodeId: 'f2', error: injectResourceContention() },
      { nodeId: 'f3', error: new Error('ZodError: validation') },
      { nodeId: 'f4', error: new Error('unsupported platform') },
      { nodeId: 'f5', error: new Error('conflict detected') },
      { nodeId: 'f6', error: new Error('loop detected') },
      { nodeId: 'f7', error: injectPermissionBlocked('/sys') },
      { nodeId: 'f8', error: injectMissingInfo('config.json') }
    ];

    for (const failure of failures) {
      await sm.transition(failure.nodeId, 'pending', 'ready');
      await sm.handleError(failure.nodeId, failure.error);
      await sm.transition(failure.nodeId, 'ready', 'error');
    }

    const originalHash = sm.getStateHash();

    const replayResult = await replayFromLog(logPath);

    expect(replayResult.success).toBe(true);
    expect(Object.keys(replayResult.finalState).length).toBe(8);

    const sm2 = new DeterministicStateMachine(logPath, `${runId}-replay`);
    for (const event of replayResult.events) {
      if (event.eventType === 'state_transition') {
        const { to } = event.payload as { to: string };
        sm2['state'].set(event.nodeId, to);
      }
    }

    const replayHash = sm2.getStateHash();
    expect(replayHash).toBe(originalHash);

    const errorEvents = await getEventLog(logPath, { eventType: 'error' });
    expect(errorEvents.length).toBe(8);
  });
});
