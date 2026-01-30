import { Server, Socket, createServer } from 'net';
import type { StatusJSON } from '../contracts/cli/status.schema.js';
import type { LogsJSON } from '../contracts/cli/logs.schema.js';
import type { RecoveryJSON } from '../contracts/cli/recovery.schema.js';
import type { LLMConfig } from '../contracts/config.schema.js';
import { resolveLLMConfig, type LLMCliArgs } from '../persistence/config-loader.js';

interface JSONRPCRequest {
  jsonrpc: '2.0';
  id: string;
  method: string;
  params: Record<string, unknown>;
}

interface JSONRPCResponse {
  jsonrpc: '2.0';
  id: string;
  result?: unknown;
  error?: {
    code: number;
    message: string;
    data?: unknown;
  };
}

export class DaemonServer {
  private server: Server | null = null;
  private clients: Set<Socket> = new Set();
  private runId = 'run-' + Date.now();
  private dagVersion = 'v1.0';
  private llmConfigs: Map<string, LLMConfig> = new Map();

  protected createServer(handler: (socket: Socket) => void): Server {
    return createServer(handler);
  }

  async start(socketPath: string): Promise<void> {
    if (this.server) {
      throw new Error('Server already running');
    }

    return new Promise((resolve, reject) => {
      const server = this.createServer((socket) => {
        this.handleConnection(socket);
      });

      server.on('error', reject);

      server.listen(socketPath, () => {
        this.server = server;
        resolve();
      });
    });
  }

  async stop(): Promise<void> {
    if (!this.server) {
      return;
    }

    for (const client of this.clients) {
      client.destroy();
    }
    this.clients.clear();

    return new Promise((resolve) => {
      this.server!.close(() => {
        this.server = null;
        resolve();
      });
    });
  }

  private handleConnection(socket: Socket): void {
    this.clients.add(socket);
    let buffer = '';

    socket.on('data', (data) => {
      buffer += data.toString();

      while (true) {
        const newlineIndex = buffer.indexOf('\n');
        if (newlineIndex === -1) {
          break;
        }

        const line = buffer.slice(0, newlineIndex);
        buffer = buffer.slice(newlineIndex + 1);

        if (line.trim()) {
          this.handleMessage(socket, line);
        }
      }
    });

    socket.on('close', () => {
      this.clients.delete(socket);
    });

    socket.on('error', (error) => {
      console.error('Socket error:', error);
      this.clients.delete(socket);
    });
  }

  private handleMessage(socket: Socket, line: string): void {
    let request: JSONRPCRequest;

    try {
      request = JSON.parse(line);
    } catch (error) {
      const response: JSONRPCResponse = {
        jsonrpc: '2.0',
        id: 'unknown',
        error: {
          code: -32700,
          message: 'Parse error'
        }
      };
      socket.write(JSON.stringify(response) + '\n');
      return;
    }

    this.handleRPC(socket, request);
  }

  private async handleRPC(socket: Socket, request: JSONRPCRequest): Promise<void> {
    let response: JSONRPCResponse;

    try {
      const result = await this.dispatch(request.method, request.params);
      response = {
        jsonrpc: '2.0',
        id: request.id,
        result
      };
    } catch (error) {
      const err = error as Error & { code?: number };
      response = {
        jsonrpc: '2.0',
        id: request.id,
        error: {
          code: err.code ?? -32603,
          message: err.message
        }
      };
    }

    socket.write(JSON.stringify(response) + '\n');
  }

  private async dispatch(method: string, params: Record<string, unknown>): Promise<unknown> {
    switch (method) {
      case 'daemon.ping':
        return this.handlePing();
      case 'daemon.status':
        return this.handleStatus(params);
      case 'daemon.logs':
        return this.handleLogs(params);
      case 'daemon.recover':
        return this.handleRecover(params);
      case 'daemon.submitIntent':
        return this.handleSubmitIntent(params);
      case 'daemon.shutdown':
        return this.handleShutdown();
      default: {
        const error = new Error(`Method not found: ${method}`) as Error & { code: number };
        error.code = -32601;
        throw error;
      }
    }
  }

  private handlePing(): { ok: boolean; daemonVersion: string } {
    return {
      ok: true,
      daemonVersion: '0.1.0'
    };
  }

  private handleStatus(_params: Record<string, unknown>): StatusJSON {
    return {
      version: 'v1',
      runId: this.runId,
      dagVersion: this.dagVersion,
      summary: {
        ready: 0,
        running: 0,
        blocked: 0,
        completed: 0,
        error: 0
      },
      nodes: []
    };
  }

  private handleLogs(_params: Record<string, unknown>): LogsJSON {
    return {
      version: 'v1',
      runId: this.runId,
      cursor: 'cursor-' + Date.now(),
      events: []
    };
  }

  private handleRecover(params: Record<string, unknown>): RecoveryJSON {
    const action = params.action as string;
    const nodeId = params.nodeId as string | undefined;

    return {
      version: 'v1',
      ok: true,
      action,
      nodeId
    };
  }

  private handleSubmitIntent(params: Record<string, unknown>): {
    ok: boolean;
    runId: string;
    dagVersion: string;
  } {
    const runId = 'run-' + Date.now();

    if (params.llmConfig) {
      const cliArgs = params.llmConfig as LLMCliArgs;
      const resolvedConfig = resolveLLMConfig(cliArgs, process.env);
      this.llmConfigs.set(runId, resolvedConfig);
    }

    return {
      ok: true,
      runId,
      dagVersion: 'v1.0'
    };
  }

  getLLMConfig(runId: string): LLMConfig | undefined {
    return this.llmConfigs.get(runId);
  }

  private handleShutdown(): { ok: boolean } {
    setTimeout(() => {
      this.stop().catch(console.error);
      process.exit(0);
    }, 100);

    return { ok: true };
  }
}
