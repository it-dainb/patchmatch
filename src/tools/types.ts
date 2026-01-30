import type { ToolRequest, ToolResult } from '../contracts/tool.schema.js';
import type { MCPServerConfig } from '../contracts/config.schema.js';

export type { ToolRequest, ToolResult, MCPServerConfig };

/**
 * Tool definition from MCP protocol
 */
export interface ToolDefinition {
  name: string;
  description?: string;
  inputSchema: Record<string, unknown>;
}

/**
 * Adapter interface for tool implementations
 */
export interface ToolAdapter {
  toolId: string;
  execute(request: ToolRequest, signal?: AbortSignal): Promise<ToolResult>;
}
