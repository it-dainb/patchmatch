import { describe, it, expect } from 'vitest';
import { render } from 'ink-testing-library';
import React from 'react';
import { App } from './App.js';
import type { StatusJSON } from '../contracts/cli/status.schema.js';

describe('App', () => {
  it('should render status view by default', () => {
    const status: StatusJSON = {
      version: 'v1',
      runId: 'run-123',
      dagVersion: 'v1.0',
      summary: {
        ready: 1,
        running: 0,
        blocked: 0,
        completed: 0,
        error: 0
      },
      nodes: []
    };

    const { lastFrame } = render(<App view="status" data={status} />);

    const output = lastFrame();
    expect(output).toContain('PatchMatch Status');
    expect(output).toContain('run-123');
  });

  it('should render logs view', () => {
    const logs = {
      version: 'v1' as const,
      runId: 'run-123',
      cursor: 'cursor-1',
      events: [
        {
          eventId: 'evt-1',
          ts: '2024-01-30T12:00:00Z',
          type: 'node.started',
          nodeId: 'node-1',
          payload: {}
        }
      ]
    };

    const { lastFrame } = render(<App view="logs" data={logs} />);

    const output = lastFrame();
    expect(output).toContain('Event Logs');
    expect(output).toContain('evt-1');
  });

  it('should render recovery view', () => {
    const recovery = {
      version: 'v1' as const,
      ok: true,
      action: 'skip',
      nodeId: 'node-1'
    };

    const { lastFrame } = render(<App view="recovery" data={recovery} />);

    const output = lastFrame();
    expect(output).toContain('Recovery');
    expect(output).toContain('skip');
  });

  it('should render error for unknown view', () => {
    const { lastFrame } = render(<App view="unknown" data={{}} />);

    const output = lastFrame();
    expect(output).toContain('Unknown view');
  });
});
