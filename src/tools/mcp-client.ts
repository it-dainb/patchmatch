import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import type { Transport } from '@modelcontextprotocol/sdk/shared/transport.js';
import type { ToolDefinition } from './types.js';

interface ClientInfo {
  name: string;
  version: string;
}

export class MCPToolClient {
  private client: Client;
  private transport: Transport | null = null;

  constructor(clientInfo: ClientInfo) {
    this.client = new Client(
      clientInfo,
      {
        capabilities: {}
      }
    );
  }

  async connect(transport: Transport): Promise<void> {
    this.transport = transport;
    await this.client.connect(transport);
  }

  async listTools(): Promise<ToolDefinition[]> {
    const response = await this.client.listTools();
    return response.tools;
  }

  async callTool(request: { name: string; arguments?: Record<string, unknown> }): Promise<unknown> {
    return await this.client.callTool(request);
  }

  async disconnect(): Promise<void> {
    if (this.transport) {
      await this.client.close();
      this.transport = null;
    }
  }
}
