import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { RPCClient } from './rpc-client.js';
import { EventEmitter } from 'events';

// Mock socket implementation
class MockSocket extends EventEmitter {
  connected = false;
  writtenData: string[] = [];
  destroyed = false;

  connect(path: string, callback?: () => void) {
    this.connected = true;
    if (callback) {
      setTimeout(callback, 0);
    }
    return this;
  }

  write(data: string) {
    this.writtenData.push(data);
  }

  destroy() {
    this.destroyed = true;
    this.connected = false;
  }

  end() {
    this.connected = false;
    this.emit('close');
  }
}

describe('RPCClient', () => {
  let client: RPCClient;
  let mockSocket: MockSocket;

  beforeEach(() => {
    mockSocket = new MockSocket();
    client = new RPCClient();
    // Inject mock socket
    (client as any).createSocket = () => mockSocket;
  });

  afterEach(() => {
    client.disconnect();
  });

  describe('connect', () => {
    it('should connect to Unix socket', async () => {
      const connectPromise = client.connect('/tmp/test.sock');
      
      // Socket should attempt connection
      expect(mockSocket.connected).toBe(true);

      await connectPromise;
    });

    it('should reject on connection error', async () => {
      const connectPromise = client.connect('/tmp/test.sock');
      
      mockSocket.emit('error', new Error('Connection failed'));

      await expect(connectPromise).rejects.toThrow('Connection failed');
    });

    it('should throw if already connected', async () => {
      await client.connect('/tmp/test.sock');
      
      await expect(client.connect('/tmp/test.sock')).rejects.toThrow(
        'Already connected'
      );
    });
  });

  describe('call', () => {
    beforeEach(async () => {
      await client.connect('/tmp/test.sock');
    });

    it('should send JSON-RPC request with newline delimiter', async () => {
      const callPromise = client.call('daemon.ping', {});

      // Simulate response
      const request = JSON.parse(mockSocket.writtenData[0]);
      mockSocket.emit(
        'data',
        JSON.stringify({
          jsonrpc: '2.0',
          id: request.id,
          result: { ok: true, daemonVersion: '0.1.0' }
        }) + '\n'
      );

      const result = await callPromise;
      
      expect(result).toEqual({ ok: true, daemonVersion: '0.1.0' });
      expect(mockSocket.writtenData[0]).toMatch(/"jsonrpc":"2.0"/);
      expect(mockSocket.writtenData[0]).toMatch(/"method":"daemon.ping"/);
      expect(mockSocket.writtenData[0]).toMatch(/"params":\{\}/);
      expect(mockSocket.writtenData[0].endsWith('\n')).toBe(true);
    });

    it('should handle JSON-RPC error response', async () => {
      const callPromise = client.call('daemon.ping', {});

      const request = JSON.parse(mockSocket.writtenData[0]);
      mockSocket.emit(
        'data',
        JSON.stringify({
          jsonrpc: '2.0',
          id: request.id,
          error: { code: -32602, message: 'Invalid params' }
        }) + '\n'
      );

      await expect(callPromise).rejects.toThrow('Invalid params');
    });

    it('should handle partial responses across multiple data events', async () => {
      const callPromise = client.call('daemon.status', {});

      const request = JSON.parse(mockSocket.writtenData[0]);
      const response = JSON.stringify({
        jsonrpc: '2.0',
        id: request.id,
        result: { ok: true }
      }) + '\n';

      // Send response in chunks
      mockSocket.emit('data', response.slice(0, 20));
      mockSocket.emit('data', response.slice(20));

      const result = await callPromise;
      expect(result).toEqual({ ok: true });
    });

    it('should handle multiple responses in single data event', async () => {
      const call1 = client.call('daemon.ping', {});
      const call2 = client.call('daemon.status', {});

      const req1 = JSON.parse(mockSocket.writtenData[0]);
      const req2 = JSON.parse(mockSocket.writtenData[1]);

      // Send both responses at once
      const responses = 
        JSON.stringify({ jsonrpc: '2.0', id: req1.id, result: { ok: true } }) + '\n' +
        JSON.stringify({ jsonrpc: '2.0', id: req2.id, result: { status: 'running' } }) + '\n';

      mockSocket.emit('data', responses);

      const [result1, result2] = await Promise.all([call1, call2]);
      expect(result1).toEqual({ ok: true });
      expect(result2).toEqual({ status: 'running' });
    });

    it('should throw if not connected', async () => {
      client.disconnect();
      
      await expect(client.call('daemon.ping', {})).rejects.toThrow(
        'Not connected'
      );
    });

    it('should timeout on no response', async () => {
      const callPromise = client.call('daemon.ping', {}, { timeout: 100 });

      await expect(callPromise).rejects.toThrow('Request timeout');
    }, 200);

    it('should increment request IDs', async () => {
      const call1 = client.call('daemon.ping', {});
      const call2 = client.call('daemon.status', {});

      const req1 = JSON.parse(mockSocket.writtenData[0]);
      const req2 = JSON.parse(mockSocket.writtenData[1]);

      expect(req1.id).toBe('1');
      expect(req2.id).toBe('2');

      // Resolve calls
      mockSocket.emit('data', JSON.stringify({ jsonrpc: '2.0', id: '1', result: {} }) + '\n');
      mockSocket.emit('data', JSON.stringify({ jsonrpc: '2.0', id: '2', result: {} }) + '\n');

      await Promise.all([call1, call2]);
    });
  });

  describe('disconnect', () => {
    it('should close socket', async () => {
      await client.connect('/tmp/test.sock');
      
      client.disconnect();

      expect(mockSocket.destroyed).toBe(true);
    });

    it('should be safe to call multiple times', async () => {
      await client.connect('/tmp/test.sock');
      
      client.disconnect();
      client.disconnect();

      expect(mockSocket.destroyed).toBe(true);
    });

    it('should reject pending requests on disconnect', async () => {
      await client.connect('/tmp/test.sock');
      
      const callPromise = client.call('daemon.ping', {});
      client.disconnect();

      await expect(callPromise).rejects.toThrow('Disconnected');
    });
  });
});
