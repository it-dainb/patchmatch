import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';
import Database from 'better-sqlite3';
import { initDatabase, runMigrations } from '../../persistence/database.js';
import { saveRun, saveNode, saveTransition, loadNodes } from '../../persistence/store.js';
import { logEvent, getEventLog } from '../../observability/logger.js';
import { classifyError } from '../../recovery/classifier.js';
import { getRecoveryAction } from '../../recovery/policy.js';
import { executeRecovery } from '../../recovery/executor.js';
import type { RecoveryContext } from '../../recovery/types.js';
import type { EventLogEntry } from '../../contracts/event.schema.js';
import {
  injectNetworkTimeout,
  injectResourceContention,
  injectSchemaValidation,
  injectPermissionBlocked
} from '../failure-harness.js';

interface DAGNode {
  id: string;
  dependencies: string[];
  state: 'pending' | 'ready' | 'running' | 'completed' | 'error' | 'blocked';
}

class SimpleOrchestrator {
  private nodes: Map<string, DAGNode> = new Map();
  private logPath: string;
  private runId: string;
  private db: Database.Database;
  private dagVersion: string;

  constructor(db: Database.Database, logPath: string, runId: string, dagVersion: string) {
    this.db = db;
    this.logPath = logPath;
    this.runId = runId;
    this.dagVersion = dagVersion;
  }

  addNode(id: string, dependencies: string[]): void {
    this.nodes.set(id, {
      id,
      dependencies,
      state: dependencies.length === 0 ? 'ready' : 'pending'
    });

    saveNode(this.db, {
      node_id: id,
      dag_version: this.dagVersion,
      state: dependencies.length === 0 ? 'ready' : 'pending',
      type: 'task',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });
  }

  async execute(): Promise<Map<string, DAGNode>> {
    let hasWork = true;

    while (hasWork) {
      hasWork = false;
      const readyNodes = Array.from(this.nodes.values()).filter(n => n.state === 'ready');

      for (const node of readyNodes) {
        hasWork = true;
        await this.executeNode(node);
      }

      this.updatePendingNodes();
    }

    return this.nodes;
  }

  private async executeNode(node: DAGNode): Promise<void> {
    node.state = 'running';
    await this.logStateChange(node.id, 'ready', 'running');

    await this.sleep(10);

    node.state = 'completed';
    await this.logStateChange(node.id, 'running', 'completed');

    saveNode(this.db, {
      node_id: node.id,
      dag_version: this.dagVersion,
      state: 'completed',
      type: 'task',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });
  }

  async executeNodeWithFailure(
    nodeId: string,
    failureInjector: () => Error
  ): Promise<void> {
    const node = this.nodes.get(nodeId);
    if (!node) throw new Error(`Node ${nodeId} not found`);

    node.state = 'running';
    await this.logStateChange(nodeId, 'ready', 'running');

    const error = failureInjector();
    const errorClass = classifyError(error);

    node.state = 'error';
    await this.logStateChange(nodeId, 'running', 'error');

    const context: RecoveryContext = {
      nodeId,
      attempts: 0,
      maxRetries: 3,
      backoffBase: 100
    };

    const action = getRecoveryAction(errorClass, context);
    const result = await executeRecovery(action, context);

    if (result.ok && result.nextState === 'READY') {
      node.state = 'ready';
      await this.logStateChange(nodeId, 'error', 'ready');
    } else if (result.nextState === 'BLOCKED') {
      node.state = 'blocked';
      await this.logStateChange(nodeId, 'error', 'blocked');
    } else {
      node.state = 'error';
      await this.logStateChange(nodeId, 'error', 'error');
    }

    await this.logRecoveryEvent(nodeId, errorClass.code, action);
  }

  private updatePendingNodes(): void {
    for (const node of this.nodes.values()) {
      if (node.state === 'pending') {
        const allDepsCompleted = node.dependencies.every(depId => {
          const dep = this.nodes.get(depId);
          return dep && dep.state === 'completed';
        });

        if (allDepsCompleted) {
          node.state = 'ready';
        }
      }
    }
  }

  private async logStateChange(nodeId: string, from: string, to: string): Promise<void> {
    const event: EventLogEntry = {
      eventId: `evt-${Date.now()}-${Math.random()}`,
      ts: new Date().toISOString(),
      runId: this.runId,
      nodeId,
      eventType: 'state_transition',
      payload: { from, to },
      capturedInputs: {
        clock: new Date().toISOString(),
        seed: 42,
        toolVersion: '1.0.0'
      },
      version: 'v1'
    };

    await logEvent(this.logPath, event);

    saveTransition(this.db, {
      id: event.eventId,
      node_id: nodeId,
      from_state: from,
      to_state: to,
      ts: event.ts,
      trigger: 'orchestrator'
    });
  }

  private async logRecoveryEvent(nodeId: string, errorCode: string, action: string): Promise<void> {
    const event: EventLogEntry = {
      eventId: `evt-${Date.now()}-${Math.random()}`,
      ts: new Date().toISOString(),
      runId: this.runId,
      nodeId,
      eventType: 'recovery',
      payload: { errorCode, action },
      capturedInputs: {
        clock: new Date().toISOString(),
        seed: 42,
        toolVersion: '1.0.0'
      },
      version: 'v1'
    };

    await logEvent(this.logPath, event);
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

describe('E2E: Orchestrator Flow', () => {
  let tempDir: string;
  let db: Database.Database;
  let logPath: string;
  let runId: string;
  let dagVersion: string;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'patchmatch-orchestrator-'));
    const dbPath = path.join(tempDir, 'state.db');
    db = initDatabase(dbPath);
    runMigrations(db);

    logPath = path.join(tempDir, 'events.jsonl');
    runId = `run-${Date.now()}`;
    dagVersion = `dag-v${Date.now()}`;

    saveRun(db, {
      run_id: runId,
      started_at: new Date().toISOString(),
      ended_at: null,
      status: 'running',
      dag_version: dagVersion
    });
  });

  afterEach(async () => {
    db.close();
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  test('should execute simple linear DAG', async () => {
    const orchestrator = new SimpleOrchestrator(db, logPath, runId, dagVersion);

    orchestrator.addNode('node-1', []);
    orchestrator.addNode('node-2', ['node-1']);
    orchestrator.addNode('node-3', ['node-2']);

    const result = await orchestrator.execute();

    expect(result.get('node-1')?.state).toBe('completed');
    expect(result.get('node-2')?.state).toBe('completed');
    expect(result.get('node-3')?.state).toBe('completed');

    const events = await getEventLog(logPath, {});
    expect(events.length).toBeGreaterThanOrEqual(6);

    const node1Events = await getEventLog(logPath, { nodeId: 'node-1' });
    expect(node1Events.length).toBe(2);
    expect(node1Events[0].payload).toMatchObject({ from: 'ready', to: 'running' });
    expect(node1Events[1].payload).toMatchObject({ from: 'running', to: 'completed' });
  });

  test('should execute parallel DAG branches', async () => {
    const orchestrator = new SimpleOrchestrator(db, logPath, runId, dagVersion);

    orchestrator.addNode('root', []);
    orchestrator.addNode('branch-1', ['root']);
    orchestrator.addNode('branch-2', ['root']);
    orchestrator.addNode('merge', ['branch-1', 'branch-2']);

    const result = await orchestrator.execute();

    expect(result.get('root')?.state).toBe('completed');
    expect(result.get('branch-1')?.state).toBe('completed');
    expect(result.get('branch-2')?.state).toBe('completed');
    expect(result.get('merge')?.state).toBe('completed');

    const events = await getEventLog(logPath, {});
    expect(events.length).toBeGreaterThanOrEqual(8);
  });

  test('should handle network timeout with recovery', async () => {
    const orchestrator = new SimpleOrchestrator(db, logPath, runId, dagVersion);

    orchestrator.addNode('node-1', []);
    orchestrator.addNode('node-2', ['node-1']);

    const node1 = orchestrator['nodes'].get('node-1')!;
    node1.state = 'ready';

    await orchestrator.executeNodeWithFailure('node-1', () => injectNetworkTimeout(5000));

    const result = orchestrator['nodes'];
    const node1State = result.get('node-1')?.state;
    expect(['ready', 'completed', 'error']).toContain(node1State);

    const recoveryEvents = await getEventLog(logPath, { eventType: 'recovery' });
    expect(recoveryEvents.length).toBe(1);
    expect(recoveryEvents[0].payload).toHaveProperty('errorCode', 'network_timeout');
  });

  test('should handle resource contention with backoff', async () => {
    const orchestrator = new SimpleOrchestrator(db, logPath, runId, dagVersion);

    orchestrator.addNode('db-node', []);

    await orchestrator.executeNodeWithFailure('db-node', () => injectResourceContention());

    const result = orchestrator['nodes'];
    const nodeState = result.get('db-node')?.state;
    expect(['ready', 'error']).toContain(nodeState);

    const recoveryEvents = await getEventLog(logPath, { eventType: 'recovery' });
    expect(recoveryEvents.length).toBe(1);
    expect(recoveryEvents[0].payload).toHaveProperty('errorCode', 'resource_contention');
    expect(recoveryEvents[0].payload).toHaveProperty('action', 'backoff');
  });

  test('should block DAG on validation failure', async () => {
    const orchestrator = new SimpleOrchestrator(db, logPath, runId, dagVersion);

    orchestrator.addNode('node-1', []);
    orchestrator.addNode('node-2', ['node-1']);

    await orchestrator.executeNodeWithFailure('node-1', () => {
      const toolResult = injectSchemaValidation('requiredField');
      return new Error(toolResult.error!.message);
    });

    const result = orchestrator['nodes'];
    expect(result.get('node-1')?.state).toBe('blocked');
    expect(result.get('node-2')?.state).toBe('pending');

    const recoveryEvents = await getEventLog(logPath, { eventType: 'recovery' });
    expect(recoveryEvents.length).toBe(1);
    expect(recoveryEvents[0].payload).toHaveProperty('action', 'replan');
  });

  test('should propagate errors in DAG', async () => {
    const orchestrator = new SimpleOrchestrator(db, logPath, runId, dagVersion);

    orchestrator.addNode('node-1', []);
    orchestrator.addNode('node-2', ['node-1']);
    orchestrator.addNode('node-3', ['node-2']);

    await orchestrator.executeNodeWithFailure('node-1', () => injectPermissionBlocked('/critical/path'));

    const result = orchestrator['nodes'];
    expect(result.get('node-1')?.state).toBe('error');
    expect(result.get('node-2')?.state).toBe('pending');
    expect(result.get('node-3')?.state).toBe('pending');

    const nodes = loadNodes(db, dagVersion);
    expect(nodes.length).toBe(3);
  });

  test('should execute complex diamond DAG', async () => {
    const orchestrator = new SimpleOrchestrator(db, logPath, runId, dagVersion);

    orchestrator.addNode('start', []);
    orchestrator.addNode('left-1', ['start']);
    orchestrator.addNode('left-2', ['left-1']);
    orchestrator.addNode('right-1', ['start']);
    orchestrator.addNode('right-2', ['right-1']);
    orchestrator.addNode('merge', ['left-2', 'right-2']);
    orchestrator.addNode('end', ['merge']);

    const result = await orchestrator.execute();

    expect(result.get('start')?.state).toBe('completed');
    expect(result.get('left-1')?.state).toBe('completed');
    expect(result.get('left-2')?.state).toBe('completed');
    expect(result.get('right-1')?.state).toBe('completed');
    expect(result.get('right-2')?.state).toBe('completed');
    expect(result.get('merge')?.state).toBe('completed');
    expect(result.get('end')?.state).toBe('completed');

    const events = await getEventLog(logPath, {});
    expect(events.length).toBeGreaterThanOrEqual(14);

    const completedNodes = Array.from(result.values()).filter(n => n.state === 'completed');
    expect(completedNodes.length).toBe(7);
  });

  test('should track state transitions in database', async () => {
    const orchestrator = new SimpleOrchestrator(db, logPath, runId, dagVersion);

    orchestrator.addNode('tracked', []);

    await orchestrator.execute();

    const nodes = loadNodes(db, dagVersion);
    const trackedNode = nodes.find(n => n.node_id === 'tracked');
    expect(trackedNode).toBeDefined();
    expect(trackedNode!.state).toBe('completed');

    const transitions = db.prepare(`
      SELECT * FROM transitions WHERE node_id = ?
    `).all('tracked') as Array<{
      from_state: string;
      to_state: string;
      trigger: string;
    }>;

    expect(transitions.length).toBeGreaterThanOrEqual(2);
    expect(transitions[0].from_state).toBe('ready');
    expect(transitions[0].to_state).toBe('running');
    expect(transitions[1].from_state).toBe('running');
    expect(transitions[1].to_state).toBe('completed');
  });
});
