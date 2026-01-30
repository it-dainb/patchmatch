import { RPCClient } from './rpc-client.js';
import { StatusJSONSchema } from '../contracts/cli/status.schema.js';
import { LogsJSONSchema } from '../contracts/cli/logs.schema.js';
import { RecoveryJSONSchema } from '../contracts/cli/recovery.schema.js';
import { LLMCliArgs } from '../persistence/config-loader.js';

interface StatusOptions {
  json: boolean;
  runId?: string;
}

interface LogsOptions {
  json: boolean;
  cursor?: string;
  limit?: number;
}

interface RecoveryOptions {
  json: boolean;
  action: string;
  nodeId?: string;
  reason?: string;
}

interface SubmitIntentOptions {
  intentPath: string;
  intentData: unknown;
  llmConfig?: LLMCliArgs;
}

export class CLI {
  constructor(private socketPath: string) {}

  protected createClient(): RPCClient {
    return new RPCClient();
  }

  async status(options: StatusOptions): Promise<void> {
    const client = this.createClient();

    try {
      await client.connect(this.socketPath);

      const params = options.runId ? { runId: options.runId } : {};
      const result = await client.call('daemon.status', params);

      if (options.json) {
        this.outputJSON(result, StatusJSONSchema);
      } else {
        this.displayStatus(result);
      }
    } finally {
      client.disconnect();
    }
  }

  async logs(options: LogsOptions): Promise<void> {
    const client = this.createClient();

    try {
      await client.connect(this.socketPath);

      const params: Record<string, unknown> = {
        limit: options.limit ?? 10
      };
      if (options.cursor) {
        params.cursor = options.cursor;
      }

      const result = await client.call('daemon.logs', params);

      if (options.json) {
        this.outputJSON(result, LogsJSONSchema);
      } else {
        this.displayLogs(result);
      }
    } finally {
      client.disconnect();
    }
  }

  async recovery(options: RecoveryOptions): Promise<void> {
    const client = this.createClient();

    try {
      await client.connect(this.socketPath);

      const params: Record<string, unknown> = {
        action: options.action
      };
      if (options.nodeId) {
        params.nodeId = options.nodeId;
      }
      if (options.reason) {
        params.reason = options.reason;
      }

      const result = await client.call('daemon.recover', params);

      if (options.json) {
        this.outputJSON(result, RecoveryJSONSchema);
      } else {
        this.displayRecovery(result);
      }
    } finally {
      client.disconnect();
    }
  }

  async submitIntent(options: SubmitIntentOptions): Promise<void> {
    const client = this.createClient();

    try {
      await client.connect(this.socketPath);

      const params: Record<string, unknown> = {
        intent: options.intentData
      };

      if (options.llmConfig) {
        params.llmConfig = options.llmConfig;
      }

      const result = await client.call('daemon.submitIntent', params);

      console.log('Submitted intent');
      console.log(`Run ID: ${(result as any).runId}`);
      console.log(`DAG Version: ${(result as any).dagVersion}`);
    } finally {
      client.disconnect();
    }
  }

  async ping(): Promise<void> {
    const client = this.createClient();

    try {
      await client.connect(this.socketPath);

      const result = await client.call('daemon.ping', {}) as {
        ok: boolean;
        daemonVersion: string;
      };

      console.log(`Daemon is running (version ${result.daemonVersion})`);
    } finally {
      client.disconnect();
    }
  }

  async shutdown(): Promise<void> {
    const client = this.createClient();

    try {
      await client.connect(this.socketPath);

      await client.call('daemon.shutdown', {});

      console.log('Daemon shutting down');
    } finally {
      client.disconnect();
    }
  }

  private outputJSON(result: unknown, schema: any): void {
    const parsed = schema.safeParse(result);

    if (!parsed.success) {
      const errorEnvelope = {
        error: {
          code: -32602,
          message: 'JSON validation failed',
          data: {
            issues: parsed.error.issues
          }
        }
      };
      console.log(JSON.stringify(errorEnvelope));
    } else {
      console.log(JSON.stringify(parsed.data));
    }
  }

  private displayStatus(result: unknown): void {
    const status = result as any;
    console.log(`Run ID: ${status.runId}`);
    console.log(`DAG Version: ${status.dagVersion}`);
    console.log('\nSummary:');
    console.log(`  Ready: ${status.summary.ready}`);
    console.log(`  Running: ${status.summary.running}`);
    console.log(`  Blocked: ${status.summary.blocked}`);
    console.log(`  Completed: ${status.summary.completed}`);
    console.log(`  Error: ${status.summary.error}`);
  }

  private displayLogs(result: unknown): void {
    const logs = result as any;
    console.log(`Run ID: ${logs.runId}`);
    console.log(`Cursor: ${logs.cursor}\n`);

    for (const event of logs.events) {
      console.log(
        `[${event.ts}] ${event.eventId} - ${event.type}${
          event.nodeId ? ` (${event.nodeId})` : ''
        }`
      );
    }
  }

  private displayRecovery(result: unknown): void {
    const recovery = result as any;
    console.log(`Recovery action: ${recovery.action}`);
    if (recovery.nodeId) {
      console.log(`Node: ${recovery.nodeId}`);
    }
    console.log(`Status: ${recovery.ok ? 'Success' : 'Failed'}`);
  }
}
