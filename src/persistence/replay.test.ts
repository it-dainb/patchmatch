import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';
import { logEvent } from '../observability/logger';
import { replayFromLog } from './replay';
import type { EventLogEntry } from '../contracts/event.schema';

describe('replay', () => {
  let tempDir: string;
  let logPath: string;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'patchmatch-test-'));
    logPath = path.join(tempDir, 'logs', 'run-test.jsonl');
  });

  afterEach(async () => {
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  describe('replayFromLog', () => {
    it('should replay state transitions from event log', async () => {
      const events: EventLogEntry[] = [
        {
          eventId: 'evt-1',
          ts: new Date().toISOString(),
          runId: 'run-1',
          nodeId: 'node-1',
          eventType: 'state_transition',
          payload: { from: 'pending', to: 'running' },
          capturedInputs: { clock: new Date().toISOString(), seed: 42, toolVersion: '1.0.0' },
          version: 'v1'
        },
        {
          eventId: 'evt-2',
          ts: new Date().toISOString(),
          runId: 'run-1',
          nodeId: 'node-1',
          eventType: 'state_transition',
          payload: { from: 'running', to: 'completed' },
          capturedInputs: { clock: new Date().toISOString(), seed: 42, toolVersion: '1.0.0' },
          version: 'v1'
        }
      ];

      for (const event of events) {
        await logEvent(logPath, event);
      }

      const result = await replayFromLog(logPath);

      expect(result.success).toBe(true);
      expect(result.events).toHaveLength(2);
      expect(result.finalState['node-1']).toBe('completed');
    });

    it('should return empty result for non-existent log', async () => {
      const missingPath = path.join(tempDir, 'missing.jsonl');
      const result = await replayFromLog(missingPath);

      expect(result.success).toBe(true);
      expect(result.events).toEqual([]);
      expect(result.finalState).toEqual({});
    });

    it('should track tool calls in replay', async () => {
      const events: EventLogEntry[] = [
        {
          eventId: 'evt-1',
          ts: new Date().toISOString(),
          runId: 'run-1',
          nodeId: 'node-1',
          eventType: 'tool_call',
          payload: { toolId: 'bash', args: ['ls'] },
          capturedInputs: { clock: new Date().toISOString(), seed: 42, toolVersion: '1.0.0' },
          version: 'v1'
        },
        {
          eventId: 'evt-2',
          ts: new Date().toISOString(),
          runId: 'run-1',
          nodeId: 'node-1',
          eventType: 'tool_result',
          payload: { toolId: 'bash', result: 'file.txt' },
          capturedInputs: { clock: new Date().toISOString(), seed: 42, toolVersion: '1.0.0' },
          version: 'v1'
        }
      ];

      for (const event of events) {
        await logEvent(logPath, event);
      }

      const result = await replayFromLog(logPath);

      expect(result.success).toBe(true);
      expect(result.events).toHaveLength(2);
      expect(result.events[0].eventType).toBe('tool_call');
      expect(result.events[1].eventType).toBe('tool_result');
    });

    it('should handle multiple nodes in replay', async () => {
      const events: EventLogEntry[] = [
        {
          eventId: 'evt-1',
          ts: new Date().toISOString(),
          runId: 'run-1',
          nodeId: 'node-1',
          eventType: 'state_transition',
          payload: { from: 'pending', to: 'running' },
          capturedInputs: { clock: new Date().toISOString(), seed: 42, toolVersion: '1.0.0' },
          version: 'v1'
        },
        {
          eventId: 'evt-2',
          ts: new Date().toISOString(),
          runId: 'run-1',
          nodeId: 'node-2',
          eventType: 'state_transition',
          payload: { from: 'pending', to: 'running' },
          capturedInputs: { clock: new Date().toISOString(), seed: 42, toolVersion: '1.0.0' },
          version: 'v1'
        }
      ];

      for (const event of events) {
        await logEvent(logPath, event);
      }

      const result = await replayFromLog(logPath);

      expect(result.success).toBe(true);
      expect(result.finalState['node-1']).toBe('running');
      expect(result.finalState['node-2']).toBe('running');
    });
  });
});
