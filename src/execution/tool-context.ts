import type { AgentHandle } from './types.js';

export interface ToolContext {
  nodeId: string;
  sessionId: string;
  abortSignal: AbortSignal;
  timeoutMs: number;
}

export function createToolContext(
  handle: AgentHandle,
  sessionId: string,
  timeoutMs: number = 30000
): ToolContext {
  return {
    nodeId: handle.nodeId,
    sessionId,
    abortSignal: handle.abortController.signal,
    timeoutMs
  };
}
