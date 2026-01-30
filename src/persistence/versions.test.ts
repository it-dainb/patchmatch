import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';
import { recordVersions, loadVersions } from './versions';

describe('versions', () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'patchmatch-test-'));
  });

  afterEach(async () => {
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  describe('recordVersions', () => {
    it('should record package versions to JSON', async () => {
      const versionsPath = path.join(tempDir, 'versions.json');

      await recordVersions(versionsPath);

      const content = await fs.readFile(versionsPath, 'utf-8');
      const versions = JSON.parse(content);

      expect(versions.mcpSdk).toBe('1.25.3');
      expect(versions.zod).toBe('4.3.6');
      expect(versions.betterSqlite3).toBe('12.6.2');
      expect(versions.inkTestingLibrary).toBe('4.0.0');
    });
  });

  describe('loadVersions', () => {
    it('should load versions from JSON file', async () => {
      const versionsPath = path.join(tempDir, 'versions.json');
      await recordVersions(versionsPath);

      const versions = await loadVersions(versionsPath);

      expect(versions.mcpSdk).toBe('1.25.3');
      expect(versions.zod).toBe('4.3.6');
      expect(versions.betterSqlite3).toBe('12.6.2');
      expect(versions.inkTestingLibrary).toBe('4.0.0');
    });

    it('should throw error for non-existent file', async () => {
      const versionsPath = path.join(tempDir, 'missing.json');

      await expect(loadVersions(versionsPath)).rejects.toThrow();
    });
  });
});
