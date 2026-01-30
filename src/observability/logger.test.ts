import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';
import { logEvent, getEventLog } from './logger';
import type { EventLogEntry } from '../contracts/event.schema';

describe('logger', () => {
  let tempDir: string;
  let logPath: string;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'patchmatch-test-'));
    logPath = path.join(tempDir, 'logs', 'run-test.jsonl');
  });

  afterEach(async () => {
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  describe('logEvent', () => {
    it('should create log file if it does not exist', async () => {
      const event: EventLogEntry = {
        eventId: 'evt-1',
        ts: new Date().toISOString(),
        runId: 'run-test',
        nodeId: 'node-1',
        eventType: 'state_transition',
        payload: { from: 'pending', to: 'running' },
        capturedInputs: { clock: new Date().toISOString(), seed: 42, toolVersion: '1.0.0' },
        version: 'v1'
      };

      await logEvent(logPath, event);

      const content = await fs.readFile(logPath, 'utf-8');
      const lines = content.trim().split('\n');
      expect(lines).toHaveLength(1);
      
      const logged = JSON.parse(lines[0]);
      expect(logged.eventId).toBe('evt-1');
      expect(logged.eventType).toBe('state_transition');
    });

    it('should append multiple events to JSONL', async () => {
      const event1: EventLogEntry = {
        eventId: 'evt-1',
        ts: new Date().toISOString(),
        runId: 'run-test',
        nodeId: 'node-1',
        eventType: 'state_transition',
        payload: { from: 'pending', to: 'running' },
        capturedInputs: { clock: new Date().toISOString(), seed: 42, toolVersion: '1.0.0' },
        version: 'v1'
      };

      const event2: EventLogEntry = {
        eventId: 'evt-2',
        ts: new Date().toISOString(),
        runId: 'run-test',
        nodeId: 'node-1',
        eventType: 'tool_call',
        payload: { toolId: 'bash', args: ['ls'] },
        capturedInputs: { clock: new Date().toISOString(), seed: 42, toolVersion: '1.0.0' },
        version: 'v1'
      };

      await logEvent(logPath, event1);
      await logEvent(logPath, event2);

      const content = await fs.readFile(logPath, 'utf-8');
      const lines = content.trim().split('\n');
      expect(lines).toHaveLength(2);
      
      const logged1 = JSON.parse(lines[0]);
      const logged2 = JSON.parse(lines[1]);
      expect(logged1.eventId).toBe('evt-1');
      expect(logged2.eventId).toBe('evt-2');
    });
  });

  describe('getEventLog', () => {
    it('should return empty array for non-existent log', async () => {
      const events = await getEventLog(logPath, {});
      expect(events).toEqual([]);
    });

    it('should return all events when no filter provided', async () => {
      const event1: EventLogEntry = {
        eventId: 'evt-1',
        ts: new Date().toISOString(),
        runId: 'run-test',
        nodeId: 'node-1',
        eventType: 'state_transition',
        payload: {},
        capturedInputs: { clock: new Date().toISOString(), seed: 42, toolVersion: '1.0.0' },
        version: 'v1'
      };

      const event2: EventLogEntry = {
        eventId: 'evt-2',
        ts: new Date().toISOString(),
        runId: 'run-test',
        nodeId: 'node-2',
        eventType: 'tool_call',
        payload: {},
        capturedInputs: { clock: new Date().toISOString(), seed: 42, toolVersion: '1.0.0' },
        version: 'v1'
      };

      await logEvent(logPath, event1);
      await logEvent(logPath, event2);

      const events = await getEventLog(logPath, {});
      expect(events).toHaveLength(2);
      expect(events[0].eventId).toBe('evt-1');
      expect(events[1].eventId).toBe('evt-2');
    });

    it('should filter events by nodeId', async () => {
      const event1: EventLogEntry = {
        eventId: 'evt-1',
        ts: new Date().toISOString(),
        runId: 'run-test',
        nodeId: 'node-1',
        eventType: 'state_transition',
        payload: {},
        capturedInputs: { clock: new Date().toISOString(), seed: 42, toolVersion: '1.0.0' },
        version: 'v1'
      };

      const event2: EventLogEntry = {
        eventId: 'evt-2',
        ts: new Date().toISOString(),
        runId: 'run-test',
        nodeId: 'node-2',
        eventType: 'tool_call',
        payload: {},
        capturedInputs: { clock: new Date().toISOString(), seed: 42, toolVersion: '1.0.0' },
        version: 'v1'
      };

      await logEvent(logPath, event1);
      await logEvent(logPath, event2);

      const events = await getEventLog(logPath, { nodeId: 'node-1' });
      expect(events).toHaveLength(1);
      expect(events[0].nodeId).toBe('node-1');
    });

    it('should filter events by eventType', async () => {
      const event1: EventLogEntry = {
        eventId: 'evt-1',
        ts: new Date().toISOString(),
        runId: 'run-test',
        nodeId: 'node-1',
        eventType: 'state_transition',
        payload: {},
        capturedInputs: { clock: new Date().toISOString(), seed: 42, toolVersion: '1.0.0' },
        version: 'v1'
      };

      const event2: EventLogEntry = {
        eventId: 'evt-2',
        ts: new Date().toISOString(),
        runId: 'run-test',
        nodeId: 'node-1',
        eventType: 'tool_call',
        payload: {},
        capturedInputs: { clock: new Date().toISOString(), seed: 42, toolVersion: '1.0.0' },
        version: 'v1'
      };

      await logEvent(logPath, event1);
      await logEvent(logPath, event2);

      const events = await getEventLog(logPath, { eventType: 'tool_call' });
      expect(events).toHaveLength(1);
      expect(events[0].eventType).toBe('tool_call');
    });
  });
});
