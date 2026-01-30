import type { Node } from '../contracts/node.schema.js';
import type { ToolResult } from '../contracts/tool.schema.js';
import type { AgentContext, AgentHandle, ExecutionResult } from './types.js';
import type { ToolContext } from './tool-context.js';

const activeHandles = new Map<string, AgentHandle>();

export function DispatchAgent(node: Node, _context: AgentContext): AgentHandle {
  const handle: AgentHandle = {
    nodeId: node.nodeId,
    startedAt: new Date(),
    abortController: new AbortController()
  };

  activeHandles.set(node.nodeId, handle);

  return handle;
}

export async function ExecuteTool(
  toolId: string,
  args: object,
  ctx: ToolContext
): Promise<ToolResult> {
  if (!toolId || toolId.trim() === '') {
    throw new Error('toolId must be non-empty');
  }

  if (!args || typeof args !== 'object') {
    throw new Error('args must be an object');
  }

  if (ctx.abortSignal.aborted) {
    throw new Error('EXECUTION_ABORTED: Execution was aborted');
  }

  const startTime = Date.now();

  return new Promise((resolve, reject) => {
    const abortHandler = () => {
      reject(new Error('EXECUTION_ABORTED: Execution was aborted'));
    };

    ctx.abortSignal.addEventListener('abort', abortHandler);

    const timeoutId = setTimeout(() => {
      ctx.abortSignal.removeEventListener('abort', abortHandler);

      if (ctx.abortSignal.aborted) {
        reject(new Error('EXECUTION_ABORTED: Execution was aborted'));
      } else {
        const durationMs = Date.now() - startTime;
        resolve({
          toolId,
          ok: true,
          data: { mock: true },
          durationMs
        });
      }
    }, 1);

    if (ctx.abortSignal.aborted) {
      clearTimeout(timeoutId);
      ctx.abortSignal.removeEventListener('abort', abortHandler);
      reject(new Error('EXECUTION_ABORTED: Execution was aborted'));
    }
  });
}

export async function CollectResult(handle: AgentHandle): Promise<ExecutionResult> {
  if (handle.abortController.signal.aborted) {
    return {
      ok: false,
      error: {
        code: 'EXECUTION_ABORTED',
        message: 'Execution was aborted'
      }
    };
  }

  return new Promise((resolve) => {
    const timeoutId = setTimeout(() => {
      if (handle.abortController.signal.aborted) {
        resolve({
          ok: false,
          error: {
            code: 'EXECUTION_ABORTED',
            message: 'Execution was aborted'
          }
        });
      } else {
        resolve({
          ok: true,
          output: {
            nodeId: handle.nodeId,
            completedAt: new Date()
          }
        });
      }
    }, 1);

    handle.abortController.signal.addEventListener('abort', () => {
      clearTimeout(timeoutId);
      resolve({
        ok: false,
        error: {
          code: 'EXECUTION_ABORTED',
          message: 'Execution was aborted'
        }
      });
    });
  });
}

export function AbortExecution(handle: AgentHandle): void {
  handle.abortController.abort();
  activeHandles.delete(handle.nodeId);
}
