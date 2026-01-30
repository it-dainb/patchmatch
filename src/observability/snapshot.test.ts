import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';
import { takeSnapshot, loadSnapshot } from './snapshot';

describe('snapshot', () => {
  let tempDir: string;
  let snapshotDir: string;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'patchmatch-test-'));
    snapshotDir = path.join(tempDir, 'snapshots');
  });

  afterEach(async () => {
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  describe('takeSnapshot', () => {
    it('should save node state snapshot', async () => {
      const state = {
        nodeId: 'node-1',
        state: 'running',
        data: { result: 42 }
      };

      const snapshotId = await takeSnapshot(snapshotDir, 'run-1', 'node-1', state);
      
      expect(snapshotId).toMatch(/^run-1\/node-node-1-/);
      
      const snapshotPath = path.join(snapshotDir, snapshotId + '.json');
      const content = await fs.readFile(snapshotPath, 'utf-8');
      const loaded = JSON.parse(content);
      
      expect(loaded.nodeId).toBe('node-1');
      expect(loaded.data.result).toBe(42);
    });

    it('should create unique snapshots for same node', async () => {
      const state1 = { nodeId: 'node-1', counter: 1 };
      const state2 = { nodeId: 'node-1', counter: 2 };

      const snap1 = await takeSnapshot(snapshotDir, 'run-1', 'node-1', state1);
      
      await new Promise(resolve => setTimeout(resolve, 10));
      
      const snap2 = await takeSnapshot(snapshotDir, 'run-1', 'node-1', state2);

      expect(snap1).not.toBe(snap2);
    });
  });

  describe('loadSnapshot', () => {
    it('should load saved snapshot', async () => {
      const state = {
        nodeId: 'node-1',
        state: 'completed',
        result: 'success'
      };

      const snapshotId = await takeSnapshot(snapshotDir, 'run-1', 'node-1', state);
      const loaded = await loadSnapshot(snapshotDir, snapshotId);

      expect(loaded).toEqual(state);
    });

    it('should throw error for non-existent snapshot', async () => {
      await expect(
        loadSnapshot(snapshotDir, 'run-1/node-node-1-nonexistent')
      ).rejects.toThrow();
    });
  });
});
