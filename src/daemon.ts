#!/usr/bin/env node

import { DaemonServer } from './daemon/daemon-server.js';
import { mkdirSync, existsSync } from 'fs';
import { join } from 'path';

const DAEMON_DIR = '.patchmatch';
const SOCKET_PATH = join(DAEMON_DIR, 'pm.sock');

async function main(): Promise<void> {
  if (!existsSync(DAEMON_DIR)) {
    mkdirSync(DAEMON_DIR, { recursive: true });
  }

  const server = new DaemonServer();

  process.on('SIGTERM', async () => {
    console.log('Received SIGTERM, shutting down...');
    await server.stop();
    process.exit(0);
  });

  process.on('SIGINT', async () => {
    console.log('Received SIGINT, shutting down...');
    await server.stop();
    process.exit(0);
  });

  try {
    await server.start(SOCKET_PATH);
    console.log(`PatchMatch daemon listening on ${SOCKET_PATH}`);
    console.log(`Daemon version: 0.1.0`);
  } catch (error) {
    console.error('Failed to start daemon:', error);
    process.exit(1);
  }
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
