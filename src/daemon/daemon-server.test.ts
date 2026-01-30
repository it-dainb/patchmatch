import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { DaemonServer } from './daemon-server.js';
import { EventEmitter } from 'events';

class MockServer extends EventEmitter {
  listening = false;
  destroyed = false;
  socketPath = '';
  sockets: MockSocket[] = [];

  listen(path: string, callback?: () => void) {
    this.socketPath = path;
    this.listening = true;
    if (callback) {
      setTimeout(callback, 0);
    }
    return this;
  }

  close(callback?: () => void) {
    this.listening = false;
    this.destroyed = true;
    if (callback) {
      setTimeout(callback, 0);
    }
    return this;
  }

  simulateConnection(): MockSocket {
    const socket = new MockSocket();
    this.sockets.push(socket);
    this.emit('connection', socket);
    return socket;
  }
}

class MockSocket extends EventEmitter {
  writtenData: string[] = [];
  destroyed = false;

  write(data: string) {
    this.writtenData.push(data);
  }

  destroy() {
    this.destroyed = true;
    this.emit('close');
  }

  simulateData(data: string) {
    this.emit('data', Buffer.from(data));
  }
}

describe('DaemonServer', () => {
  let server: DaemonServer;
  let mockServer: MockServer;

  beforeEach(() => {
    mockServer = new MockServer();
    server = new DaemonServer();
    (server as any).createServer = (handler: (socket: MockSocket) => void) => {
      mockServer.on('connection', handler);
      return mockServer;
    };
  });

  afterEach(async () => {
    await server.stop();
  });

  describe('start', () => {
    it('should start server on Unix socket', async () => {
      await server.start('/tmp/test.sock');

      expect(mockServer.listening).toBe(true);
      expect(mockServer.socketPath).toBe('/tmp/test.sock');
    });

    it('should throw if already started', async () => {
      await server.start('/tmp/test.sock');

      await expect(server.start('/tmp/test.sock')).rejects.toThrow(
        'Server already running'
      );
    });
  });

  describe('RPC methods', () => {
    beforeEach(async () => {
      await server.start('/tmp/test.sock');
    });

    it('should handle daemon.ping', async () => {
      const socket = mockServer.simulateConnection();

      socket.simulateData(
        JSON.stringify({
          jsonrpc: '2.0',
          id: '1',
          method: 'daemon.ping',
          params: {}
        }) + '\n'
      );

      await new Promise((resolve) => setTimeout(resolve, 10));

      expect(socket.writtenData.length).toBe(1);
      const response = JSON.parse(socket.writtenData[0]);
      expect(response.jsonrpc).toBe('2.0');
      expect(response.id).toBe('1');
      expect(response.result).toEqual({
        ok: true,
        daemonVersion: '0.1.0'
      });
    });

    it('should handle daemon.status with default params', async () => {
      const socket = mockServer.simulateConnection();

      socket.simulateData(
        JSON.stringify({
          jsonrpc: '2.0',
          id: '2',
          method: 'daemon.status',
          params: {}
        }) + '\n'
      );

      await new Promise((resolve) => setTimeout(resolve, 10));

      const response = JSON.parse(socket.writtenData[0]);
      expect(response.result).toMatchObject({
        version: 'v1',
        runId: expect.any(String),
        dagVersion: expect.any(String),
        summary: {
          ready: expect.any(Number),
          running: expect.any(Number),
          blocked: expect.any(Number),
          completed: expect.any(Number),
          error: expect.any(Number)
        },
        nodes: expect.any(Array)
      });
    });

    it('should handle daemon.logs with pagination', async () => {
      const socket = mockServer.simulateConnection();

      socket.simulateData(
        JSON.stringify({
          jsonrpc: '2.0',
          id: '3',
          method: 'daemon.logs',
          params: { limit: 10 }
        }) + '\n'
      );

      await new Promise((resolve) => setTimeout(resolve, 10));

      const response = JSON.parse(socket.writtenData[0]);
      expect(response.result).toMatchObject({
        version: 'v1',
        runId: expect.any(String),
        cursor: expect.any(String),
        events: expect.any(Array)
      });
    });

    it('should handle daemon.recover', async () => {
      const socket = mockServer.simulateConnection();

      socket.simulateData(
        JSON.stringify({
          jsonrpc: '2.0',
          id: '4',
          method: 'daemon.recover',
          params: {
            action: 'skip',
            nodeId: 'node-1',
            reason: 'Test recovery'
          }
        }) + '\n'
      );

      await new Promise((resolve) => setTimeout(resolve, 10));

      const response = JSON.parse(socket.writtenData[0]);
      expect(response.result).toMatchObject({
        version: 'v1',
        ok: true,
        action: 'skip',
        nodeId: 'node-1'
      });
    });

    it('should handle daemon.submitIntent', async () => {
      const socket = mockServer.simulateConnection();

      socket.simulateData(
        JSON.stringify({
          jsonrpc: '2.0',
          id: '5',
          method: 'daemon.submitIntent',
          params: {
            intent: {
              goal: 'Test goal',
              context: []
            }
          }
        }) + '\n'
      );

      await new Promise((resolve) => setTimeout(resolve, 10));

      const response = JSON.parse(socket.writtenData[0]);
      expect(response.result).toMatchObject({
        ok: true,
        runId: expect.any(String),
        dagVersion: expect.any(String)
      });
    });

    it('should handle daemon.shutdown', async () => {
      const socket = mockServer.simulateConnection();

      socket.simulateData(
        JSON.stringify({
          jsonrpc: '2.0',
          id: '6',
          method: 'daemon.shutdown',
          params: {}
        }) + '\n'
      );

      await new Promise((resolve) => setTimeout(resolve, 10));

      const response = JSON.parse(socket.writtenData[0]);
      expect(response.result).toEqual({ ok: true });
    });

    it('should return error for unknown method', async () => {
      const socket = mockServer.simulateConnection();

      socket.simulateData(
        JSON.stringify({
          jsonrpc: '2.0',
          id: '7',
          method: 'daemon.unknown',
          params: {}
        }) + '\n'
      );

      await new Promise((resolve) => setTimeout(resolve, 10));

      const response = JSON.parse(socket.writtenData[0]);
      expect(response.error).toBeDefined();
      expect(response.error.code).toBe(-32601);
      expect(response.error.message).toContain('Method not found');
    });

    it('should handle malformed JSON', async () => {
      const socket = mockServer.simulateConnection();

      socket.simulateData('not json\n');

      await new Promise((resolve) => setTimeout(resolve, 10));

      const response = JSON.parse(socket.writtenData[0]);
      expect(response.error).toBeDefined();
      expect(response.error.code).toBe(-32700);
      expect(response.error.message).toContain('Parse error');
    });

    it('should handle partial messages across multiple data events', async () => {
      const socket = mockServer.simulateConnection();

      const message = JSON.stringify({
        jsonrpc: '2.0',
        id: '8',
        method: 'daemon.ping',
        params: {}
      }) + '\n';

      socket.simulateData(message.slice(0, 20));
      socket.simulateData(message.slice(20));

      await new Promise((resolve) => setTimeout(resolve, 10));

      expect(socket.writtenData.length).toBe(1);
      const response = JSON.parse(socket.writtenData[0]);
      expect(response.result.ok).toBe(true);
    });
  });

  describe('stop', () => {
    it('should stop server and cleanup', async () => {
      await server.start('/tmp/test.sock');

      await server.stop();

      expect(mockServer.destroyed).toBe(true);
    });

    it('should be safe to call multiple times', async () => {
      await server.start('/tmp/test.sock');

      await server.stop();
      await server.stop();

      expect(mockServer.destroyed).toBe(true);
    });

    it('should disconnect all clients', async () => {
      await server.start('/tmp/test.sock');

      const socket1 = mockServer.simulateConnection();
      const socket2 = mockServer.simulateConnection();

      await server.stop();

      expect(socket1.destroyed).toBe(true);
      expect(socket2.destroyed).toBe(true);
    });
  });

  describe('LLM config handling', () => {
    beforeEach(async () => {
      await server.start('/tmp/test.sock');
    });

    it('should store and retrieve LLM config for a run', async () => {
      const socket = mockServer.simulateConnection();

      socket.simulateData(
        JSON.stringify({
          jsonrpc: '2.0',
          id: '9',
          method: 'daemon.submitIntent',
          params: {
            intent: {
              goal: 'Test with LLM config',
              context: []
            },
            llmConfig: {
              provider: 'anthropic',
              model: 'claude-3',
              baseUrl: 'https://api.anthropic.com',
              apiKey: 'test-key'
            }
          }
        }) + '\n'
      );

      await new Promise((resolve) => setTimeout(resolve, 10));

      const response = JSON.parse(socket.writtenData[0]);
      expect(response.result.ok).toBe(true);

      const runId = response.result.runId;
      const storedConfig = server.getLLMConfig(runId);

      expect(storedConfig).toBeDefined();
      expect(storedConfig?.provider).toBe('anthropic');
      expect(storedConfig?.model).toBe('claude-3');
      expect(storedConfig?.baseUrl).toBe('https://api.anthropic.com');
      expect(storedConfig?.apiKey).toBe('test-key');
      expect(storedConfig?.stream).toBe(true);
    });

    it('should handle submitIntent without LLM config', async () => {
      const socket = mockServer.simulateConnection();

      socket.simulateData(
        JSON.stringify({
          jsonrpc: '2.0',
          id: '10',
          method: 'daemon.submitIntent',
          params: {
            intent: {
              goal: 'Test without LLM config',
              context: []
            }
          }
        }) + '\n'
      );

      await new Promise((resolve) => setTimeout(resolve, 10));

      const response = JSON.parse(socket.writtenData[0]);
      expect(response.result.ok).toBe(true);

      const runId = response.result.runId;
      const storedConfig = server.getLLMConfig(runId);

      expect(storedConfig).toBeUndefined();
    });

    it('should return undefined for non-existent runId', () => {
      const config = server.getLLMConfig('non-existent-run');
      expect(config).toBeUndefined();
    });
  });
});
