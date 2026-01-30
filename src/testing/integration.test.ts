import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';
import Database from 'better-sqlite3';
import { initDatabase, runMigrations } from '../persistence/database';
import { saveRun, saveNode, saveTransition, loadRun, loadNodes, getTransitions } from '../persistence/store';
import { loadConfig, recordVersions, loadVersions } from '../persistence';
import { logEvent, getEventLog } from '../observability/logger';
import { takeSnapshot, loadSnapshot } from '../observability/snapshot';
import { replayFromLog } from '../persistence/replay';
import type { EventLogEntry } from '../contracts/event.schema';

describe('Integration: Observability + Persistence', () => {
  let tempDir: string;
  let db: Database.Database;
  let logPath: string;
  let snapshotDir: string;
  let configPath: string;
  let versionsPath: string;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'patchmatch-integration-'));
    
    const dbPath = path.join(tempDir, 'state.db');
    db = initDatabase(dbPath);
    runMigrations(db);

    logPath = path.join(tempDir, 'logs', 'run-integration.jsonl');
    snapshotDir = path.join(tempDir, 'snapshots');
    configPath = path.join(tempDir, 'config.json');
    versionsPath = path.join(tempDir, 'meta', 'versions.json');
  });

  afterEach(async () => {
    db.close();
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  it('should support complete observability workflow', async () => {
    const runId = 'run-integration-1';
    const nodeId = 'node-task-1';
    const dagVersion = 'dag-v1';

    const run = {
      run_id: runId,
      started_at: new Date().toISOString(),
      ended_at: null,
      status: 'running',
      dag_version: dagVersion
    };
    saveRun(db, run);

    const node = {
      node_id: nodeId,
      dag_version: dagVersion,
      state: 'pending',
      type: 'task',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    saveNode(db, node);

    const event1: EventLogEntry = {
      eventId: 'evt-1',
      ts: new Date().toISOString(),
      runId,
      nodeId,
      eventType: 'state_transition',
      payload: { from: 'pending', to: 'running' },
      capturedInputs: { clock: new Date().toISOString(), seed: 42, toolVersion: '1.0.0' },
      version: 'v1'
    };
    await logEvent(logPath, event1);

    node.state = 'running';
    node.updated_at = new Date().toISOString();
    saveNode(db, node);

    const transition = {
      id: 'trans-1',
      node_id: nodeId,
      from_state: 'pending',
      to_state: 'running',
      ts: new Date().toISOString(),
      trigger: 'start'
    };
    saveTransition(db, transition);

    const snapshot1 = await takeSnapshot(snapshotDir, runId, nodeId, {
      nodeId,
      state: 'running',
      startedAt: node.updated_at
    });

    const event2: EventLogEntry = {
      eventId: 'evt-2',
      ts: new Date().toISOString(),
      runId,
      nodeId,
      eventType: 'state_transition',
      payload: { from: 'running', to: 'completed' },
      capturedInputs: { clock: new Date().toISOString(), seed: 42, toolVersion: '1.0.0' },
      version: 'v1'
    };
    await logEvent(logPath, event2);

    node.state = 'completed';
    node.updated_at = new Date().toISOString();
    saveNode(db, node);

    const loadedRun = loadRun(db, runId);
    expect(loadedRun).not.toBeNull();
    expect(loadedRun!.status).toBe('running');

    const loadedNodes = loadNodes(db, dagVersion);
    expect(loadedNodes).toHaveLength(1);
    expect(loadedNodes[0].state).toBe('completed');

    const transitions = getTransitions(db, nodeId);
    expect(transitions).toHaveLength(1);
    expect(transitions[0].to_state).toBe('running');

    const events = await getEventLog(logPath, {});
    expect(events).toHaveLength(2);
    expect(events[0].eventType).toBe('state_transition');

    const replayResult = await replayFromLog(logPath);
    expect(replayResult.success).toBe(true);
    expect(replayResult.finalState[nodeId]).toBe('completed');

    const snapshotData = await loadSnapshot(snapshotDir, snapshot1);
    expect(snapshotData).toHaveProperty('nodeId', nodeId);
    expect(snapshotData).toHaveProperty('state', 'running');
  });

  it('should load config with defaults', async () => {
    const configData = {
      retentionRuns: 30,
      sync: { enabled: false, basePath: '' },
      mcpServers: []
    };

    await fs.writeFile(configPath, JSON.stringify(configData), 'utf-8');

    const config = await loadConfig(configPath);
    expect(config.retentionRuns).toBe(30);
    expect(config.logPageSize).toBe(200);
    expect(config.verification.strict).toBe(true);
  });

  it('should record and load versions', async () => {
    await recordVersions(versionsPath);

    const versions = await loadVersions(versionsPath);
    expect(versions.mcpSdk).toBe('1.25.3');
    expect(versions.zod).toBe('4.3.6');
    expect(versions.betterSqlite3).toBe('12.6.2');
    expect(versions.inkTestingLibrary).toBe('4.0.0');
  });

  it('should verify daemon startup creates required tables', () => {
    const tables = db.prepare(`
      SELECT name FROM sqlite_master 
      WHERE type='table' 
      ORDER BY name
    `).all() as Array<{ name: string }>;

    const tableNames = tables.map(t => t.name);
    
    expect(tableNames).toContain('runs');
    expect(tableNames).toContain('dag_versions');
    expect(tableNames).toContain('nodes');
    expect(tableNames).toContain('transitions');
    expect(tableNames).toContain('recovery_attempts');
    expect(tableNames).toContain('tool_calls');
    expect(tableNames).toContain('agent_calls');
    expect(tableNames).toContain('contexts');
  });
});
