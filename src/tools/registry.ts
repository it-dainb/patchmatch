import type { ToolAdapter, ToolRequest, ToolResult } from './types.js';

export class ToolRegistry {
  private adapters: Map<string, ToolAdapter> = new Map();

  registerAdapter(adapter: ToolAdapter): void {
    this.adapters.set(adapter.toolId, adapter);
  }

  getAdapter(toolId: string): ToolAdapter | undefined {
    return this.adapters.get(toolId);
  }

  async executeTool(request: ToolRequest, signal?: AbortSignal): Promise<ToolResult> {
    const adapter = this.adapters.get(request.toolId);

    if (!adapter) {
      return {
        toolId: request.toolId,
        ok: false,
        errorClass: 'unsupported_env',
        stderr: `Tool not found: ${request.toolId}`,
        durationMs: 0
      };
    }

    return await adapter.execute(request, signal);
  }
}
