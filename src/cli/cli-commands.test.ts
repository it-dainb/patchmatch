import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { CLI } from './cli-commands.js';
import type { RPCClient } from './rpc-client.js';

class MockRPCClient {
  connected = false;
  responses = new Map<string, unknown>();
  shouldFailConnect = false;

  async connect(socketPath: string): Promise<void> {
    if (this.shouldFailConnect) {
      throw new Error('Connection failed');
    }
    this.connected = true;
  }

  async call(method: string, params: object): Promise<unknown> {
    if (!this.connected) {
      throw new Error('Not connected');
    }

    const key = JSON.stringify({ method, params });
    const response = this.responses.get(key);
    
    if (response instanceof Error) {
      throw response;
    }
    
    if (!response) {
      throw new Error(`No mock response for ${method}`);
    }

    return response;
  }

  disconnect(): void {
    this.connected = false;
  }

  setResponse(method: string, params: object, response: unknown): void {
    const key = JSON.stringify({ method, params });
    this.responses.set(key, response);
  }
}

describe('CLI', () => {
  let cli: CLI;
  let mockClient: MockRPCClient;
  let consoleOutput: string[];
  let consoleErrors: string[];

  beforeEach(() => {
    mockClient = new MockRPCClient();
    cli = new CLI('.patchmatch/pm.sock');
    (cli as any).createClient = () => mockClient;

    consoleOutput = [];
    consoleErrors = [];

    vi.spyOn(console, 'log').mockImplementation((...args) => {
      consoleOutput.push(args.join(' '));
    });

    vi.spyOn(console, 'error').mockImplementation((...args) => {
      consoleErrors.push(args.join(' '));
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('status command', () => {
    it('should display human-readable status', async () => {
      mockClient.setResponse('daemon.status', {}, {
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
        nodes: []
      });

      await cli.status({ json: false });

      expect(consoleOutput.join('\n')).toContain('Run ID: run-123');
      expect(consoleOutput.join('\n')).toContain('DAG Version: v1.0');
      expect(consoleOutput.join('\n')).toContain('Ready: 2');
      expect(consoleOutput.join('\n')).toContain('Running: 1');
      expect(consoleOutput.join('\n')).toContain('Completed: 5');
    });

    it('should output valid JSON with --json', async () => {
      const statusData = {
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
        nodes: []
      };

      mockClient.setResponse('daemon.status', {}, statusData);

      await cli.status({ json: true });

      const output = consoleOutput.join('');
      const parsed = JSON.parse(output);
      
      expect(parsed).toEqual(statusData);
    });

    it('should validate JSON output against schema', async () => {
      const invalidData = {
        version: 'v1',
        runId: 'run-123',
        summary: {
          ready: 2
        }
      };

      mockClient.setResponse('daemon.status', {}, invalidData);

      await cli.status({ json: true });

      const output = consoleOutput.join('');
      const parsed = JSON.parse(output);
      
      expect(parsed.error).toBeDefined();
      expect(parsed.error.code).toBe(-32602);
      expect(parsed.error.message).toContain('validation');
    });

    it('should handle connection errors', async () => {
      const errorClient = new MockRPCClient();
      errorClient.shouldFailConnect = true;
      
      (cli as any).createClient = () => errorClient;

      await expect(cli.status({ json: false })).rejects.toThrow('Connection failed');
    });
  });

  describe('logs command', () => {
    it('should display human-readable logs', async () => {
      mockClient.setResponse('daemon.logs', { limit: 10 }, {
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
      });

      await cli.logs({ json: false, limit: 10 });

      expect(consoleOutput.join('\n')).toContain('evt-1');
      expect(consoleOutput.join('\n')).toContain('node.started');
      expect(consoleOutput.join('\n')).toContain('evt-2');
      expect(consoleOutput.join('\n')).toContain('node.completed');
    });

    it('should output valid JSON with --json', async () => {
      const logsData = {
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
          }
        ]
      };

      mockClient.setResponse('daemon.logs', { limit: 20 }, logsData);

      await cli.logs({ json: true, limit: 20 });

      const output = consoleOutput.join('');
      const parsed = JSON.parse(output);
      
      expect(parsed).toEqual(logsData);
    });

    it('should support cursor pagination', async () => {
      const logsData = {
        version: 'v1',
        runId: 'run-123',
        cursor: 'cursor-2',
        events: []
      };

      mockClient.setResponse(
        'daemon.logs',
        { limit: 10, cursor: 'cursor-1' },
        logsData
      );

      await cli.logs({ json: false, cursor: 'cursor-1', limit: 10 });

      expect(consoleOutput.join('\n')).toContain('cursor-2');
    });

    it('should validate JSON output against schema', async () => {
      const invalidData = {
        version: 'v1',
        runId: 'run-123'
      };

      mockClient.setResponse('daemon.logs', { limit: 10 }, invalidData);

      await cli.logs({ json: true, limit: 10 });

      const output = consoleOutput.join('');
      const parsed = JSON.parse(output);
      
      expect(parsed.error).toBeDefined();
      expect(parsed.error.code).toBe(-32602);
    });
  });

  describe('recovery command', () => {
    it('should trigger recovery action', async () => {
      mockClient.setResponse(
        'daemon.recover',
        { action: 'skip', nodeId: 'node-1', reason: 'Test' },
        {
          version: 'v1',
          ok: true,
          action: 'skip',
          nodeId: 'node-1'
        }
      );

      await cli.recovery({
        json: false,
        action: 'skip',
        nodeId: 'node-1',
        reason: 'Test'
      });

      expect(consoleOutput.join('\n')).toContain('Recovery action: skip');
      expect(consoleOutput.join('\n')).toContain('Node: node-1');
    });

    it('should output valid JSON with --json', async () => {
      const recoveryData = {
        version: 'v1',
        ok: true,
        action: 'retry',
        nodeId: 'node-2'
      };

      mockClient.setResponse(
        'daemon.recover',
        { action: 'retry', nodeId: 'node-2' },
        recoveryData
      );

      await cli.recovery({
        json: true,
        action: 'retry',
        nodeId: 'node-2'
      });

      const output = consoleOutput.join('');
      const parsed = JSON.parse(output);
      
      expect(parsed).toEqual(recoveryData);
    });

    it('should validate JSON output against schema', async () => {
      const invalidData = {
        ok: true
      };

      mockClient.setResponse(
        'daemon.recover',
        { action: 'skip' },
        invalidData
      );

      await cli.recovery({ json: true, action: 'skip' });

      const output = consoleOutput.join('');
      const parsed = JSON.parse(output);
      
      expect(parsed.error).toBeDefined();
      expect(parsed.error.code).toBe(-32602);
    });
  });

  describe('submitIntent command', () => {
    it('should submit intent from file', async () => {
      const intent = {
        goal: 'Test goal',
        context: []
      };

      mockClient.setResponse(
        'daemon.submitIntent',
        { intent },
        {
          ok: true,
          runId: 'run-456',
          dagVersion: 'v1.1'
        }
      );

      await cli.submitIntent({ intentPath: '/tmp/intent.json', intentData: intent });

      expect(consoleOutput.join('\n')).toContain('Submitted intent');
      expect(consoleOutput.join('\n')).toContain('run-456');
    });
  });

  describe('ping command', () => {
    it('should ping daemon', async () => {
      mockClient.setResponse('daemon.ping', {}, {
        ok: true,
        daemonVersion: '0.1.0'
      });

      await cli.ping();

      expect(consoleOutput.join('\n')).toContain('Daemon is running');
      expect(consoleOutput.join('\n')).toContain('0.1.0');
    });
  });

  describe('shutdown command', () => {
    it('should send shutdown signal', async () => {
      mockClient.setResponse('daemon.shutdown', {}, {
        ok: true
      });

      await cli.shutdown();

      expect(consoleOutput.join('\n')).toContain('Daemon shutting down');
    });
  });
});
