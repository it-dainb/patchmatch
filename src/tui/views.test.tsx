import { describe, it, expect } from 'vitest';
import { render } from 'ink-testing-library';
import React from 'react';
import { StatusView } from './StatusView.js';
import { LogsView } from './LogsView.js';
import { RecoveryView } from './RecoveryView.js';
import type { StatusJSON } from '../contracts/cli/status.schema.js';
import type { LogsJSON } from '../contracts/cli/logs.schema.js';
import type { RecoveryJSON } from '../contracts/cli/recovery.schema.js';

describe('TUI Components', () => {
  describe('StatusView', () => {
    it('should render status information', () => {
      const status: StatusJSON = {
        version: 'v1',
        runId: 'run-123',
        dagVersion: 'v1.0',
        summary: {
          ready: 2,
          running: 1,
          blocked: 0,
          completed: 5,
          error: 0
        },
        nodes: [
          {
            nodeId: 'node-1',
            state: 'completed',
            type: 'planning',
            updatedAt: '2024-01-30T12:00:00Z'
          }
        ]
      };

      const { lastFrame } = render(<StatusView status={status} />);

      const output = lastFrame();
      expect(output).toContain('run-123');
      expect(output).toContain('v1.0');
      expect(output).toContain('Ready: 2');
      expect(output).toContain('Running: 1');
      expect(output).toContain('Completed: 5');
    });

    it('should highlight error state', () => {
      const status: StatusJSON = {
        version: 'v1',
        runId: 'run-456',
        dagVersion: 'v1.1',
        summary: {
          ready: 0,
          running: 0,
          blocked: 0,
          completed: 3,
          error: 2
        },
        nodes: []
      };

      const { lastFrame } = render(<StatusView status={status} />);

      const output = lastFrame();
      expect(output).toContain('Error: 2');
    });

    it('should render node list', () => {
      const status: StatusJSON = {
        version: 'v1',
        runId: 'run-789',
        dagVersion: 'v1.2',
        summary: {
          ready: 1,
          running: 1,
          blocked: 0,
          completed: 1,
          error: 0
        },
        nodes: [
          {
            nodeId: 'node-1',
            state: 'completed',
            type: 'planning',
            updatedAt: '2024-01-30T12:00:00Z'
          },
          {
            nodeId: 'node-2',
            state: 'running',
            type: 'execution',
            updatedAt: '2024-01-30T12:01:00Z'
          }
        ]
      };

      const { lastFrame } = render(<StatusView status={status} />);

      const output = lastFrame();
      expect(output).toContain('node-1');
      expect(output).toContain('completed');
      expect(output).toContain('node-2');
      expect(output).toContain('running');
    });
  });

  describe('LogsView', () => {
    it('should render log events', () => {
      const logs: LogsJSON = {
        version: 'v1',
        runId: 'run-123',
        cursor: 'cursor-1',
        events: [
          {
            eventId: 'evt-1',
            ts: '2024-01-30T12:00:00Z',
            type: 'node.started',
            nodeId: 'node-1',
            payload: {}
          },
          {
            eventId: 'evt-2',
            ts: '2024-01-30T12:00:01Z',
            type: 'node.completed',
            nodeId: 'node-1',
            payload: {}
          }
        ]
      };

      const { lastFrame } = render(<LogsView logs={logs} />);

      const output = lastFrame();
      expect(output).toContain('evt-1');
      expect(output).toContain('node.started');
      expect(output).toContain('evt-2');
      expect(output).toContain('node.completed');
    });

    it('should handle empty event list', () => {
      const logs: LogsJSON = {
        version: 'v1',
        runId: 'run-456',
        cursor: null,
        events: []
      };

      const { lastFrame } = render(<LogsView logs={logs} />);

      const output = lastFrame();
      expect(output).toContain('No events');
    });

    it('should display cursor info', () => {
      const logs: LogsJSON = {
        version: 'v1',
        runId: 'run-789',
        cursor: 'cursor-abc',
        events: []
      };

      const { lastFrame } = render(<LogsView logs={logs} />);

      const output = lastFrame();
      expect(output).toContain('cursor-abc');
    });
  });

  describe('RecoveryView', () => {
    it('should render recovery success', () => {
      const recovery: RecoveryJSON = {
        version: 'v1',
        ok: true,
        action: 'skip',
        nodeId: 'node-1'
      };

      const { lastFrame } = render(<RecoveryView recovery={recovery} />);

      const output = lastFrame();
      expect(output).toContain('skip');
      expect(output).toContain('node-1');
      expect(output).toContain('Success');
    });

    it('should render recovery failure', () => {
      const recovery: RecoveryJSON = {
        version: 'v1',
        ok: false,
        action: 'retry',
        error: {
          code: -32001,
          message: 'Recovery failed'
        }
      };

      const { lastFrame } = render(<RecoveryView recovery={recovery} />);

      const output = lastFrame();
      expect(output).toContain('retry');
      expect(output).toContain('Failed');
      expect(output).toContain('Recovery failed');
    });

    it('should handle missing node ID', () => {
      const recovery: RecoveryJSON = {
        version: 'v1',
        ok: true,
        action: 'restart'
      };

      const { lastFrame } = render(<RecoveryView recovery={recovery} />);

      const output = lastFrame();
      expect(output).toContain('restart');
      expect(output).toContain('Success');
    });
  });
});
