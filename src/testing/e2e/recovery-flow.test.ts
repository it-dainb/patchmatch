import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';
import Database from 'better-sqlite3';
import { initDatabase, runMigrations } from '../../persistence/database.js';
import { logEvent, getEventLog } from '../../observability/logger.js';
import { classifyError } from '../../recovery/classifier.js';
import { getRecoveryAction } from '../../recovery/policy.js';
import { executeRecovery } from '../../recovery/executor.js';
import type { RecoveryContext, ErrorClass } from '../../recovery/types.js';
import type { EventLogEntry } from '../../contracts/event.schema.js';
import {
  injectNetworkTimeout,
  injectResourceContention,
  injectSchemaValidation,
  injectUnsupportedEnv,
  injectStateSyncDivergence,
  injectRunawayLoop,
  injectPermissionBlocked,
  injectMissingInfo
} from '../failure-harness.js';

interface RecoveryAttempt {
  attempt: number;
  errorClass: ErrorClass;
  action: string;
  result: 'success' | 'failure' | 'blocked';
  delayMs?: number;
}

class RecoveryEngine {
  private attempts: Map<string, RecoveryAttempt[]> = new Map();
  private logPath: string;
  private runId: string;
  private db: Database.Database;

  constructor(db: Database.Database, logPath: string, runId: string) {
    this.db = db;
    this.logPath = logPath;
    this.runId = runId;
  }

  async handleFailure(
    nodeId: string,
    error: Error,
    maxRetries: number = 3,
    backoffBase: number = 100
  ): Promise<RecoveryAttempt[]> {
    const errorClass = classifyError(error);
    const nodeAttempts: RecoveryAttempt[] = [];

    let attempt = 0;
    let shouldContinue = true;

    while (shouldContinue && attempt <= maxRetries) {
      const context: RecoveryContext = {
        nodeId,
        attempts: attempt,
        maxRetries,
        backoffBase
      };

      const action = getRecoveryAction(errorClass, context);
      const result = await executeRecovery(action, context);

      const attemptRecord: RecoveryAttempt = {
        attempt,
        errorClass,
        action,
        result: result.ok ? 'success' : 'failure',
        delayMs: result.delayMs
      };

      if (action === 'replan' || action === 'escalate') {
        attemptRecord.result = 'blocked';
        shouldContinue = false;
      } else if (action === 'abort') {
        attemptRecord.result = 'failure';
        shouldContinue = false;
      } else if (action === 'backoff' && attempt >= maxRetries) {
        shouldContinue = false;
      }

      nodeAttempts.push(attemptRecord);

      await this.logRecoveryAttempt(nodeId, attemptRecord);

      this.recordAttemptInDB(nodeId, errorClass, action, attemptRecord.result);

      attempt++;
    }

    this.attempts.set(nodeId, nodeAttempts);
    return nodeAttempts;
  }

  getAttempts(nodeId: string): RecoveryAttempt[] {
    return this.attempts.get(nodeId) || [];
  }

  private async logRecoveryAttempt(nodeId: string, attempt: RecoveryAttempt): Promise<void> {
    const event: EventLogEntry = {
      eventId: `evt-${Date.now()}-${Math.random()}`,
      ts: new Date().toISOString(),
      runId: this.runId,
      nodeId,
      eventType: 'recovery',
      payload: {
        attempt: attempt.attempt,
        errorClass: attempt.errorClass.code,
        action: attempt.action,
        result: attempt.result,
        delayMs: attempt.delayMs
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

  private recordAttemptInDB(
    nodeId: string,
    errorClass: ErrorClass,
    action: string,
    result: string
  ): void {
    this.db.prepare(`
      INSERT INTO recovery_attempts (
        id, node_id, error_class, action, attempt, ts
      ) VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      `attempt-${Date.now()}-${Math.random()}`,
      nodeId,
      errorClass.code,
      action,
      0,
      new Date().toISOString()
    );
  }
}

describe('E2E: Recovery Flow', () => {
  let tempDir: string;
  let db: Database.Database;
  let logPath: string;
  let runId: string;
  let recoveryEngine: RecoveryEngine;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'patchmatch-recovery-'));
    const dbPath = path.join(tempDir, 'state.db');
    db = initDatabase(dbPath);
    runMigrations(db);

    logPath = path.join(tempDir, 'events.jsonl');
    runId = `run-${Date.now()}`;
    recoveryEngine = new RecoveryEngine(db, logPath, runId);
  });

  afterEach(async () => {
    db.close();
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  test('F1: Network timeout retry cycle', async () => {
    const error = injectNetworkTimeout(5000);

    const attempts = await recoveryEngine.handleFailure('node-1', error, 3, 100);

    expect(attempts.length).toBeGreaterThan(0);
    expect(attempts[0].action).toBe('retry');
    expect(attempts[0].errorClass.class).toBe(1);

    const lastAttempt = attempts[attempts.length - 1];
    expect(['retry', 'backoff']).toContain(lastAttempt.action);

    const events = await getEventLog(logPath, { nodeId: 'node-1' });
    expect(events.length).toBe(attempts.length);

    const dbAttempts = db.prepare(`
      SELECT * FROM recovery_attempts WHERE node_id = ?
    `).all('node-1') as Array<{ error_class: string; action: string }>;

    expect(dbAttempts.length).toBe(attempts.length);
    expect(dbAttempts[0].error_class).toBe('network_timeout');
  });

  test('F2: Resource contention bounded backoff', async () => {
    const error = injectResourceContention();

    const attempts = await recoveryEngine.handleFailure('node-2', error, 5, 50);

    expect(attempts.length).toBeGreaterThan(0);
    
    const backoffAttempts = attempts.filter(a => a.action === 'backoff');
    expect(backoffAttempts.length).toBeGreaterThan(0);
    expect(backoffAttempts.every(a => a.delayMs && a.delayMs > 0)).toBe(true);

    const lastAttempt = attempts[attempts.length - 1];
    expect(['backoff', 'abort']).toContain(lastAttempt.action);

    const events = await getEventLog(logPath, { nodeId: 'node-2' });
    expect(events.length).toBe(attempts.length);

    const delays = backoffAttempts.map(a => a.delayMs || 0);
    for (let i = 1; i < delays.length; i++) {
      expect(delays[i]).toBeGreaterThanOrEqual(delays[i - 1] * 0.5);
    }
  });

  test('F3: Schema validation immediate replan', async () => {
    const toolResult = injectSchemaValidation('username');
    const error = new Error(toolResult.error!.message);

    const attempts = await recoveryEngine.handleFailure('node-3', error, 3, 100);

    expect(attempts.length).toBe(1);
    expect(attempts[0].action).toBe('replan');
    expect(attempts[0].result).toBe('blocked');

    const events = await getEventLog(logPath, { nodeId: 'node-3' });
    expect(events.length).toBe(1);
    expect(events[0].payload).toHaveProperty('action', 'replan');
  });

  test('F4: Unsupported environment immediate abort', async () => {
    const error = injectUnsupportedEnv('win32');

    const attempts = await recoveryEngine.handleFailure('node-4', error, 3, 100);

    expect(attempts.length).toBe(1);
    expect(attempts[0].action).toBe('abort');
    expect(attempts[0].result).toBe('failure');

    const events = await getEventLog(logPath, { nodeId: 'node-4' });
    expect(events.length).toBe(1);
    expect(events[0].payload).toHaveProperty('action', 'abort');
  });

  test('F5: State sync divergence triggers replan', async () => {
    const error = injectStateSyncDivergence();

    const attempts = await recoveryEngine.handleFailure('node-5', error, 3, 100);

    expect(attempts.length).toBe(1);
    expect(attempts[0].action).toBe('replan');
    expect(attempts[0].result).toBe('blocked');
    expect(attempts[0].errorClass.class).toBe(5);
  });

  test('F6: Runaway loop immediate abort', async () => {
    const error = injectRunawayLoop(5);

    const attempts = await recoveryEngine.handleFailure('node-6', error, 3, 100);

    expect(attempts.length).toBe(1);
    expect(attempts[0].action).toBe('abort');
    expect(attempts[0].result).toBe('failure');
    expect(attempts[0].errorClass.code).toBe('runaway_loop');
  });

  test('F7: Permission blocked escalates', async () => {
    const error = injectPermissionBlocked('/protected/resource');

    const attempts = await recoveryEngine.handleFailure('node-7', error, 3, 100);

    expect(attempts.length).toBe(1);
    expect(attempts[0].action).toBe('escalate');
    expect(attempts[0].result).toBe('blocked');
    expect(attempts[0].errorClass.class).toBe(7);
  });

  test('F8: Missing info escalates', async () => {
    const error = injectMissingInfo('config.json');

    const attempts = await recoveryEngine.handleFailure('node-8', error, 3, 100);

    expect(attempts.length).toBe(1);
    expect(attempts[0].action).toBe('escalate');
    expect(attempts[0].result).toBe('blocked');
    expect(attempts[0].errorClass.code).toBe('missing_info');
  });

  test('Complete recovery cycle with multiple nodes', async () => {
    const scenarios = [
      { nodeId: 'node-net', error: injectNetworkTimeout(1000) },
      { nodeId: 'node-db', error: injectResourceContention() },
      { nodeId: 'node-val', error: new Error('ZodError: Invalid input') },
      { nodeId: 'node-perm', error: injectPermissionBlocked('/sys') }
    ];

    for (const scenario of scenarios) {
      await recoveryEngine.handleFailure(scenario.nodeId, scenario.error, 3, 100);
    }

    const allEvents = await getEventLog(logPath, {});
    expect(allEvents.length).toBeGreaterThanOrEqual(4);

    const recoveryEvents = await getEventLog(logPath, { eventType: 'recovery' });
    expect(recoveryEvents.length).toBeGreaterThanOrEqual(4);

    const dbAttempts = db.prepare(`
      SELECT node_id, COUNT(*) as count FROM recovery_attempts GROUP BY node_id
    `).all() as Array<{ node_id: string; count: number }>;

    expect(dbAttempts.length).toBe(4);
  });

  test('Retry exhaustion leads to final action', async () => {
    const error = injectNetworkTimeout(10000);

    const attempts = await recoveryEngine.handleFailure('node-exhaust', error, 3, 100);

    expect(attempts.length).toBeGreaterThan(3);

    const lastAttempt = attempts[attempts.length - 1];
    expect(lastAttempt.action).toBe('backoff');

    const retries = attempts.filter(a => a.action === 'retry');
    const backoffs = attempts.filter(a => a.action === 'backoff');

    expect(retries.length).toBeGreaterThanOrEqual(3);
    expect(backoffs.length).toBeGreaterThan(0);
  });

  test('Recovery attempts are idempotent', async () => {
    const error1 = injectNetworkTimeout(3000);
    const error2 = injectNetworkTimeout(3000);

    const attempts1 = await recoveryEngine.handleFailure('node-idem-1', error1, 2, 100);
    const attempts2 = await recoveryEngine.handleFailure('node-idem-2', error2, 2, 100);

    expect(attempts1.length).toBe(attempts2.length);

    for (let i = 0; i < attempts1.length; i++) {
      expect(attempts1[i].action).toBe(attempts2[i].action);
      expect(attempts1[i].errorClass.class).toBe(attempts2[i].errorClass.class);
    }
  });

  test('Database persists all recovery attempts', async () => {
    const errors = [
      injectNetworkTimeout(1000),
      injectResourceContention(),
      injectSchemaValidation('field').error ? new Error('validation') : new Error('validation'),
      injectPermissionBlocked('/path')
    ];

    for (let i = 0; i < errors.length; i++) {
      await recoveryEngine.handleFailure(`node-${i}`, errors[i], 3, 100);
    }

    const totalAttempts = db.prepare(`
      SELECT COUNT(*) as count FROM recovery_attempts
    `).get() as { count: number };

    expect(totalAttempts.count).toBeGreaterThanOrEqual(4);

    const attemptsByNode = db.prepare(`
      SELECT node_id, error_class, action
      FROM recovery_attempts
      ORDER BY node_id, ts
    `).all() as Array<{
      node_id: string;
      error_class: string;
      action: string;
    }>;

    expect(attemptsByNode.length).toBeGreaterThanOrEqual(4);

    const networkAttempt = attemptsByNode.find(a => a.error_class === 'network_timeout');
    expect(networkAttempt).toBeDefined();
    expect(networkAttempt!.action).toBe('retry');
  });
});
