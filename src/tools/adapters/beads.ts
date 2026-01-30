import type { ToolAdapter, ToolRequest, ToolResult } from '../types.js';

type ExecResult = {
  stdout: string;
  stderr: string;
  exitCode: number;
};

type ExecFunction = (command: string, options: { timeout?: number; signal?: AbortSignal }) => Promise<ExecResult>;

async function defaultExec(command: string, options: { timeout?: number; signal?: AbortSignal }): Promise<ExecResult> {
  const { exec } = await import('child_process');
  const { promisify } = await import('util');
  const execAsync = promisify(exec);

  try {
    const result = await execAsync(command, {
      timeout: options.timeout,
      signal: options.signal
    });
    return {
      stdout: result.stdout,
      stderr: result.stderr,
      exitCode: 0
    };
  } catch (error: any) {
    if (error.killed) {
      throw new Error('TIMEOUT');
    }
    if (error.code === 'ENOENT') {
      throw new Error('ENOENT');
    }
    return {
      stdout: error.stdout || '',
      stderr: error.stderr || '',
      exitCode: error.code || 1
    };
  }
}

export class BeadsAdapter implements ToolAdapter {
  readonly toolId: string;
  private execFn: ExecFunction;

  constructor(toolId: string, execFn?: ExecFunction) {
    this.toolId = toolId;
    this.execFn = execFn || defaultExec;
  }

  async execute(request: ToolRequest, signal?: AbortSignal): Promise<ToolResult> {
    const startTime = Date.now();

    try {
      const command = this.buildCommand(request.toolId);

      let timeoutId: NodeJS.Timeout | undefined;
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => {
          reject(new Error('TIMEOUT'));
        }, request.timeoutMs);
      });

      const execPromise = this.execFn(command, {
        timeout: request.timeoutMs,
        signal
      });

      const result = await Promise.race([execPromise, timeoutPromise]);
      if (timeoutId) clearTimeout(timeoutId);

      const data = JSON.parse(result.stdout);

      return {
        toolId: this.toolId,
        ok: true,
        data,
        durationMs: Date.now() - startTime
      };
    } catch (error: any) {
      let errorClass = 'unknown';

      if (error.message === 'ENOENT') {
        errorClass = 'unsupported_env';
      } else if (error.message === 'TIMEOUT') {
        errorClass = 'network_timeout';
      } else if (signal?.aborted) {
        errorClass = 'cancelled';
      } else if (error instanceof SyntaxError) {
        errorClass = 'schema_validation';
      }

      return {
        toolId: this.toolId,
        ok: false,
        errorClass,
        stderr: error.message,
        durationMs: Date.now() - startTime
      };
    }
  }

  private buildCommand(toolId: string): string {
    switch (toolId) {
      case 'beads.info':
        return 'bd info --json';
      case 'beads.ready':
        return 'bd ready --json';
      default:
        throw new Error(`Unknown beads tool: ${toolId}`);
    }
  }
}
