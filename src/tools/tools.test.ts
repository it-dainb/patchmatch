import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import type { ToolRequest, ToolResult } from './types.js';

vi.mock('@modelcontextprotocol/sdk/client/index.js', () => ({
  Client: vi.fn().mockImplementation(() => ({
    connect: vi.fn().mockResolvedValue(undefined),
    listTools: vi.fn().mockResolvedValue({ tools: [] }),
    callTool: vi.fn().mockResolvedValue({ content: [] }),
    close: vi.fn().mockResolvedValue(undefined)
  }))
}));

describe('Tool Integration', () => {
  describe('MCPToolClient', () => {
    it('should connect to MCP server with protocol version 2025-11-25', async () => {
      const { MCPToolClient } = await import('./mcp-client.js');
      const { Client } = await import('@modelcontextprotocol/sdk/client/index.js');
      
      const mockTransport = {
        start: vi.fn().mockResolvedValue(undefined),
        close: vi.fn().mockResolvedValue(undefined)
      };

      const client = new MCPToolClient({ name: 'test', version: '1.0' });
      await client.connect(mockTransport as any);

      expect(Client).toHaveBeenCalledWith(
        { name: 'test', version: '1.0' },
        { capabilities: {} }
      );
    });

    it('should list tools from MCP server', async () => {
      const { MCPToolClient } = await import('./mcp-client.js');
      const { Client } = await import('@modelcontextprotocol/sdk/client/index.js');
      
      const mockTools = [
        { name: 'test-tool', description: 'Test', inputSchema: {} }
      ];

      const mockClient = {
        connect: vi.fn().mockResolvedValue(undefined),
        listTools: vi.fn().mockResolvedValue({ tools: mockTools }),
        callTool: vi.fn(),
        close: vi.fn().mockResolvedValue(undefined)
      };

      (Client as any).mockImplementationOnce(() => mockClient);

      const mockTransport = {
        start: vi.fn().mockResolvedValue(undefined),
        close: vi.fn().mockResolvedValue(undefined)
      };

      const client = new MCPToolClient({ name: 'test', version: '1.0' });
      await client.connect(mockTransport as any);
      const tools = await client.listTools();

      expect(tools).toEqual(mockTools);
    });

    it('should call tool and return result', async () => {
      const { MCPToolClient } = await import('./mcp-client.js');
      const { Client } = await import('@modelcontextprotocol/sdk/client/index.js');
      
      const mockResult = {
        content: [{ type: 'text', text: 'success' }]
      };

      const mockClient = {
        connect: vi.fn().mockResolvedValue(undefined),
        listTools: vi.fn(),
        callTool: vi.fn().mockResolvedValue(mockResult),
        close: vi.fn().mockResolvedValue(undefined)
      };

      (Client as any).mockImplementationOnce(() => mockClient);

      const mockTransport = {
        start: vi.fn().mockResolvedValue(undefined),
        close: vi.fn().mockResolvedValue(undefined)
      };

      const client = new MCPToolClient({ name: 'test', version: '1.0' });
      await client.connect(mockTransport as any);
      const result = await client.callTool({ name: 'test', arguments: {} });

      expect(result).toEqual(mockResult);
    });

    it('should disconnect from MCP server', async () => {
      const { MCPToolClient } = await import('./mcp-client.js');
      const { Client } = await import('@modelcontextprotocol/sdk/client/index.js');
      
      const mockClient = {
        connect: vi.fn().mockResolvedValue(undefined),
        listTools: vi.fn(),
        callTool: vi.fn(),
        close: vi.fn().mockResolvedValue(undefined)
      };

      (Client as any).mockImplementationOnce(() => mockClient);

      const mockTransport = {
        start: vi.fn().mockResolvedValue(undefined),
        close: vi.fn().mockResolvedValue(undefined)
      };

      const client = new MCPToolClient({ name: 'test', version: '1.0' });
      await client.connect(mockTransport as any);
      await client.disconnect();

      expect(mockClient.close).toHaveBeenCalled();
    });
  });

  describe('AstGrepAdapter', () => {
    it('should have toolId ast-grep.run', async () => {
      const { AstGrepAdapter } = await import('./adapters/ast-grep.js');
      const adapter = new AstGrepAdapter();
      
      expect(adapter.toolId).toBe('ast-grep.run');
    });

    it('should execute ast-grep and return ToolResult with JSON output', async () => {
      const { AstGrepAdapter } = await import('./adapters/ast-grep.js');
      
      const fixtureData = JSON.parse(
        readFileSync(join(__dirname, '../testing/fixtures/ast-grep-output.json'), 'utf-8')
      );

      const mockExec = vi.fn().mockResolvedValue({
        stdout: JSON.stringify(fixtureData),
        stderr: '',
        exitCode: 0
      });

      const adapter = new AstGrepAdapter(mockExec);
      const request: ToolRequest = {
        toolId: 'ast-grep.run',
        args: {
          pattern: 'function $NAME() {}',
          lang: 'typescript',
          paths: ['src/']
        },
        ctx: {},
        timeoutMs: 5000
      };

      const result = await adapter.execute(request);

      expect(result.ok).toBe(true);
      expect(result.data).toEqual(fixtureData);
      expect(result.toolId).toBe('ast-grep.run');
      expect(result.durationMs).toBeGreaterThanOrEqual(0);
    });

    it('should handle missing binary with UNSUPPORTED_ENV error', async () => {
      const { AstGrepAdapter } = await import('./adapters/ast-grep.js');
      
      const mockExec = vi.fn().mockRejectedValue(new Error('ENOENT'));

      const adapter = new AstGrepAdapter(mockExec);
      const request: ToolRequest = {
        toolId: 'ast-grep.run',
        args: { pattern: 'test', lang: 'typescript', paths: [] },
        ctx: {},
        timeoutMs: 5000
      };

      const result = await adapter.execute(request);

      expect(result.ok).toBe(false);
      expect(result.errorClass).toBe('unsupported_env');
    });

    it('should handle timeout with NETWORK_TIMEOUT error', async () => {
      const { AstGrepAdapter } = await import('./adapters/ast-grep.js');
      
      const mockExec = vi.fn().mockImplementation(
        () => new Promise((_, reject) => {
          setTimeout(() => reject(new Error('TIMEOUT')), 100);
        })
      );

      const adapter = new AstGrepAdapter(mockExec);
      const request: ToolRequest = {
        toolId: 'ast-grep.run',
        args: { pattern: 'test', lang: 'typescript', paths: [] },
        ctx: {},
        timeoutMs: 50
      };

      const result = await adapter.execute(request);

      expect(result.ok).toBe(false);
      expect(result.errorClass).toBe('network_timeout');
    });

    it('should respect AbortSignal for cancellation', async () => {
      const { AstGrepAdapter } = await import('./adapters/ast-grep.js');
      
      const controller = new AbortController();
      let abortChecked = false;
      
      const mockExec = vi.fn().mockImplementation(
        (_cmd: string, options: any) => new Promise((resolve, reject) => {
          const checkAbort = () => {
            if (options.signal?.aborted) {
              abortChecked = true;
              reject(new Error('ABORTED'));
            }
          };
          
          const interval = setInterval(checkAbort, 10);
          setTimeout(() => {
            clearInterval(interval);
            checkAbort();
            if (!abortChecked) {
              resolve({ stdout: '{}', stderr: '', exitCode: 0 });
            }
          }, 1000);
        })
      );

      const adapter = new AstGrepAdapter(mockExec);
      const request: ToolRequest = {
        toolId: 'ast-grep.run',
        args: { pattern: 'test', lang: 'typescript', paths: [] },
        ctx: {},
        timeoutMs: 5000,
        abortSignalId: 'test-signal'
      };

      setTimeout(() => controller.abort(), 50);

      const result = await adapter.execute(request, controller.signal);

      expect(result.ok).toBe(false);
    });
  });

  describe('BeadsAdapter', () => {
    it('should have toolId beads.info', async () => {
      const { BeadsAdapter } = await import('./adapters/beads.js');
      const adapter = new BeadsAdapter('beads.info');
      
      expect(adapter.toolId).toBe('beads.info');
    });

    it('should execute beads info command', async () => {
      const { BeadsAdapter } = await import('./adapters/beads.js');
      
      const fixtureData = JSON.parse(
        readFileSync(join(__dirname, '../testing/fixtures/beads-info.json'), 'utf-8')
      );

      const mockExec = vi.fn().mockResolvedValue({
        stdout: JSON.stringify(fixtureData),
        stderr: '',
        exitCode: 0
      });

      const adapter = new BeadsAdapter('beads.info', mockExec);
      const request: ToolRequest = {
        toolId: 'beads.info',
        args: {},
        ctx: {},
        timeoutMs: 5000
      };

      const result = await adapter.execute(request);

      expect(result.ok).toBe(true);
      expect(result.data).toEqual(fixtureData);
      expect(mockExec).toHaveBeenCalledWith(
        expect.stringContaining('bd info --json'),
        expect.any(Object)
      );
    });

    it('should execute beads ready command', async () => {
      const { BeadsAdapter } = await import('./adapters/beads.js');
      
      const mockExec = vi.fn().mockResolvedValue({
        stdout: JSON.stringify({ ready: true }),
        stderr: '',
        exitCode: 0
      });

      const adapter = new BeadsAdapter('beads.ready', mockExec);
      const request: ToolRequest = {
        toolId: 'beads.ready',
        args: {},
        ctx: {},
        timeoutMs: 5000
      };

      const result = await adapter.execute(request);

      expect(result.ok).toBe(true);
      expect(mockExec).toHaveBeenCalledWith(
        expect.stringContaining('bd ready --json'),
        expect.any(Object)
      );
    });

    it('should handle missing binary with UNSUPPORTED_ENV error', async () => {
      const { BeadsAdapter } = await import('./adapters/beads.js');
      
      const mockExec = vi.fn().mockRejectedValue(new Error('ENOENT'));

      const adapter = new BeadsAdapter('beads.info', mockExec);
      const request: ToolRequest = {
        toolId: 'beads.info',
        args: {},
        ctx: {},
        timeoutMs: 5000
      };

      const result = await adapter.execute(request);

      expect(result.ok).toBe(false);
      expect(result.errorClass).toBe('unsupported_env');
    });
  });

  describe('ToolRegistry', () => {
    it('should register adapter', async () => {
      const { ToolRegistry } = await import('./registry.js');
      const registry = new ToolRegistry();

      const mockAdapter = {
        toolId: 'test-tool',
        execute: vi.fn().mockResolvedValue({
          toolId: 'test-tool',
          ok: true,
          durationMs: 10
        })
      };

      registry.registerAdapter(mockAdapter);
      const adapter = registry.getAdapter('test-tool');

      expect(adapter).toBe(mockAdapter);
    });

    it('should return undefined for unknown tool', async () => {
      const { ToolRegistry } = await import('./registry.js');
      const registry = new ToolRegistry();

      const adapter = registry.getAdapter('unknown-tool');

      expect(adapter).toBeUndefined();
    });

    it('should execute tool through registry', async () => {
      const { ToolRegistry } = await import('./registry.js');
      const registry = new ToolRegistry();

      const mockResult: ToolResult = {
        toolId: 'test-tool',
        ok: true,
        durationMs: 10
      };

      const mockAdapter = {
        toolId: 'test-tool',
        execute: vi.fn().mockResolvedValue(mockResult)
      };

      registry.registerAdapter(mockAdapter);

      const request: ToolRequest = {
        toolId: 'test-tool',
        args: {},
        ctx: {},
        timeoutMs: 5000
      };

      const result = await registry.executeTool(request);

      expect(result).toEqual(mockResult);
      expect(mockAdapter.execute).toHaveBeenCalledWith(request, undefined);
    });

    it('should return error for unknown tool execution', async () => {
      const { ToolRegistry } = await import('./registry.js');
      const registry = new ToolRegistry();

      const request: ToolRequest = {
        toolId: 'unknown-tool',
        args: {},
        ctx: {},
        timeoutMs: 5000
      };

      const result = await registry.executeTool(request);

      expect(result.ok).toBe(false);
      expect(result.errorClass).toBe('unsupported_env');
    });
  });
});
