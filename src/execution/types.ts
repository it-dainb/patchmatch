import type { ContextPayload } from '../contracts/agent.schema.js';

export interface AgentContext {
  nodeId: string;
  taskDescription: string;
  boundedContext: ContextPayload;
  allowedTools: string[];
  timeout: number;
  abortSignal: AbortSignal;
}

export interface Operation {
  type: 'read' | 'write';
  path: string;
}

export interface AgentHandle {
  nodeId: string;
  startedAt: Date;
  abortController: AbortController;
}

export interface ExecutionError {
  code: string;
  message: string;
  details?: unknown;
}

export interface ExecutionResult {
  ok: boolean;
  output?: object;
  error?: ExecutionError;
}

export interface ValidationResult {
  valid: boolean;
  error?: ExecutionError;
}
