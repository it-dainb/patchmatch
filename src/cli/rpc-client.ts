import { Socket } from 'net';

interface JSONRPCRequest {
  jsonrpc: '2.0';
  id: string;
  method: string;
  params: object;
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

interface CallOptions {
  timeout?: number;
}

interface PendingRequest {
  resolve: (result: unknown) => void;
  reject: (error: Error) => void;
  timer?: NodeJS.Timeout;
}

export class RPCClient {
  private socket: Socket | null = null;
  private buffer = '';
  private requestId = 0;
  private pending = new Map<string, PendingRequest>();

  protected createSocket(): Socket {
    return new Socket();
  }

  async connect(socketPath: string): Promise<void> {
    if (this.socket) {
      throw new Error('Already connected');
    }

    return new Promise((resolve, reject) => {
      const socket = this.createSocket();
      
      socket.on('error', (error) => {
        reject(error);
      });

      socket.on('data', (data) => {
        this.handleData(data.toString());
      });

      socket.on('close', () => {
        this.handleClose();
      });

      socket.connect(socketPath, () => {
        this.socket = socket;
        resolve();
      });
    });
  }

  async call(
    method: string,
    params: object,
    options: CallOptions = {}
  ): Promise<unknown> {
    if (!this.socket) {
      throw new Error('Not connected');
    }

    const id = String(++this.requestId);
    const request: JSONRPCRequest = {
      jsonrpc: '2.0',
      id,
      method,
      params
    };

    return new Promise((resolve, reject) => {
      const timer = options.timeout
        ? setTimeout(() => {
            this.pending.delete(id);
            reject(new Error('Request timeout'));
          }, options.timeout)
        : undefined;

      this.pending.set(id, { resolve, reject, timer });

      const json = JSON.stringify(request) + '\n';
      this.socket!.write(json);
    });
  }

  disconnect(): void {
    if (!this.socket) {
      return;
    }

    for (const [id, pending] of this.pending.entries()) {
      if (pending.timer) {
        clearTimeout(pending.timer);
      }
      pending.reject(new Error('Disconnected'));
      this.pending.delete(id);
    }

    this.socket.destroy();
    this.socket = null;
    this.buffer = '';
  }

  private handleData(data: string): void {
    this.buffer += data;

    while (true) {
      const newlineIndex = this.buffer.indexOf('\n');
      if (newlineIndex === -1) {
        break;
      }

      const line = this.buffer.slice(0, newlineIndex);
      this.buffer = this.buffer.slice(newlineIndex + 1);

      if (line.trim()) {
        this.handleMessage(line);
      }
    }
  }

  private handleMessage(line: string): void {
    try {
      const response = JSON.parse(line) as JSONRPCResponse;
      const pending = this.pending.get(response.id);

      if (!pending) {
        return;
      }

      if (pending.timer) {
        clearTimeout(pending.timer);
      }

      this.pending.delete(response.id);

      if (response.error) {
        pending.reject(new Error(response.error.message));
      } else {
        pending.resolve(response.result);
      }
    } catch (error) {
      console.error('Failed to parse response:', error);
    }
  }

  private handleClose(): void {
    for (const [id, pending] of this.pending.entries()) {
      if (pending.timer) {
        clearTimeout(pending.timer);
      }
      pending.reject(new Error('Connection closed'));
      this.pending.delete(id);
    }
    this.socket = null;
    this.buffer = '';
  }
}
