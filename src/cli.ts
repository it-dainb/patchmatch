#!/usr/bin/env node

import { CLI } from './cli/cli-commands.js';
import { spawn } from 'child_process';
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'fs';
import { join } from 'path';

const DAEMON_DIR = '.patchmatch';
const SOCKET_PATH = join(DAEMON_DIR, 'pm.sock');
const PID_FILE = join(DAEMON_DIR, 'daemon.pid');

async function startDaemon(): Promise<void> {
  if (existsSync(SOCKET_PATH)) {
    console.log('Socket already exists, checking if daemon is running...');
    
    if (existsSync(PID_FILE)) {
      const pid = parseInt(readFileSync(PID_FILE, 'utf-8'));
      
      try {
        process.kill(pid, 0);
        console.log(`Daemon already running (PID: ${pid})`);
        return;
      } catch {
        console.log('Stale PID file, cleaning up...');
        unlinkSync(PID_FILE);
        unlinkSync(SOCKET_PATH);
      }
    } else {
      console.log('Stale socket, cleaning up...');
      unlinkSync(SOCKET_PATH);
    }
  }

  const child = spawn(process.execPath, ['dist/daemon.js'], {
    detached: true,
    stdio: 'ignore',
    cwd: process.cwd()
  });

  child.unref();

  if (child.pid) {
    writeFileSync(PID_FILE, String(child.pid));
    console.log(`Daemon started (PID: ${child.pid})`);
  } else {
    console.error('Failed to start daemon');
    process.exit(1);
  }
}

async function stopDaemon(): Promise<void> {
  const cli = new CLI(SOCKET_PATH);

  try {
    await cli.shutdown();
    
    if (existsSync(PID_FILE)) {
      unlinkSync(PID_FILE);
    }
    if (existsSync(SOCKET_PATH)) {
      unlinkSync(SOCKET_PATH);
    }

    console.log('Daemon stopped');
  } catch (error) {
    console.error('Failed to stop daemon:', (error as Error).message);
    process.exit(1);
  }
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command) {
    console.log('Usage: patchmatch <command> [options]');
    console.log('');
    console.log('Commands:');
    console.log('  daemon start              Start daemon background process');
    console.log('  daemon stop               Stop daemon');
    console.log('  status [--json]           Show current status');
    console.log('  logs [--json] [--cursor X] [--limit N]');
    console.log('                            Show event logs');
    console.log('  recovery <action> [--node-id X] [--reason Y]');
    console.log('                            Trigger recovery');
    console.log('  run --intent <path>       Submit intent to daemon');
    console.log('      [--provider <name>]   LLM provider (default: openai)');
    console.log('      [--model <name>]      LLM model (default: gpt-4.1)');
    console.log('      [--base-url <url>]    LLM base URL');
    console.log('      [--api-key <key>]     LLM API key');
    process.exit(0);
  }

  if (command === 'daemon') {
    const subcommand = args[1];
    
    if (subcommand === 'start') {
      await startDaemon();
    } else if (subcommand === 'stop') {
      await stopDaemon();
    } else {
      console.error(`Unknown daemon subcommand: ${subcommand}`);
      process.exit(1);
    }
    return;
  }

  const cli = new CLI(SOCKET_PATH);

  try {
    if (command === 'status') {
      const json = args.includes('--json');
      await cli.status({ json });
    } else if (command === 'logs') {
      const json = args.includes('--json');
      const cursorIndex = args.indexOf('--cursor');
      const cursor = cursorIndex >= 0 ? args[cursorIndex + 1] : undefined;
      const limitIndex = args.indexOf('--limit');
      const limit = limitIndex >= 0 ? parseInt(args[limitIndex + 1]) : undefined;

      await cli.logs({ json, cursor, limit });
    } else if (command === 'recovery') {
      const json = args.includes('--json');
      const action = args[1];
      const nodeIdIndex = args.indexOf('--node-id');
      const nodeId = nodeIdIndex >= 0 ? args[nodeIdIndex + 1] : undefined;
      const reasonIndex = args.indexOf('--reason');
      const reason = reasonIndex >= 0 ? args[reasonIndex + 1] : undefined;

      if (!action) {
        console.error('Recovery action required');
        process.exit(1);
      }

      await cli.recovery({ json, action, nodeId, reason });
    } else if (command === 'run') {
      const intentIndex = args.indexOf('--intent');
      if (intentIndex < 0) {
        console.error('--intent flag required');
        process.exit(1);
      }

      const intentPath = args[intentIndex + 1];
      const intentData = JSON.parse(readFileSync(intentPath, 'utf-8'));

      const providerIndex = args.indexOf('--provider');
      const provider = providerIndex >= 0 ? args[providerIndex + 1] : undefined;

      const modelIndex = args.indexOf('--model');
      const model = modelIndex >= 0 ? args[modelIndex + 1] : undefined;

      const baseUrlIndex = args.indexOf('--base-url');
      const baseUrl = baseUrlIndex >= 0 ? args[baseUrlIndex + 1] : undefined;

      const apiKeyIndex = args.indexOf('--api-key');
      const apiKey = apiKeyIndex >= 0 ? args[apiKeyIndex + 1] : undefined;

      await cli.submitIntent({ 
        intentPath, 
        intentData,
        llmConfig: { provider, model, baseUrl, apiKey }
      });
    } else if (command === 'ping') {
      await cli.ping();
    } else {
      console.error(`Unknown command: ${command}`);
      process.exit(1);
    }
  } catch (error) {
    console.error('Error:', (error as Error).message);
    process.exit(1);
  }
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
