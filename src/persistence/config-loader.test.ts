import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';
import { loadConfig, getConfig, resetConfig, resolveLLMConfig } from './config-loader';
import type { Config } from '../contracts/config.schema';

describe('config-loader', () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'patchmatch-test-'));
  });

  afterEach(async () => {
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  describe('loadConfig', () => {
    it('should load config from JSON file', async () => {
      const configPath = path.join(tempDir, 'config.json');
      const configData = {
        retentionRuns: 30,
        logPageSize: 500,
        verification: { strict: false },
        sync: { enabled: false, basePath: '' },
        mcpServers: []
      };

      await fs.writeFile(configPath, JSON.stringify(configData), 'utf-8');

      const config = await loadConfig(configPath);
      expect(config.retentionRuns).toBe(30);
      expect(config.logPageSize).toBe(500);
      expect(config.verification.strict).toBe(false);
    });

    it('should use defaults when config file missing', async () => {
      const configPath = path.join(tempDir, 'missing.json');
      
      const config = await loadConfig(configPath);
      expect(config.retentionRuns).toBe(20);
      expect(config.logPageSize).toBe(200);
      expect(config.verification.strict).toBe(true);
    });

    it('should merge partial config with defaults', async () => {
      const configPath = path.join(tempDir, 'config.json');
      const partialConfig = {
        retentionRuns: 50,
        sync: { enabled: false, basePath: '' },
        mcpServers: []
      };

      await fs.writeFile(configPath, JSON.stringify(partialConfig), 'utf-8');

      const config = await loadConfig(configPath);
      expect(config.retentionRuns).toBe(50);
      expect(config.logPageSize).toBe(200);
      expect(config.verification.strict).toBe(true);
    });
  });

  describe('getConfig', () => {
    beforeEach(() => {
      resetConfig();
    });

    it('should return cached config', async () => {
      const configPath = path.join(tempDir, 'config.json');
      const configData = {
        retentionRuns: 15,
        logPageSize: 100,
        verification: { strict: true },
        sync: { enabled: false, basePath: '' },
        mcpServers: []
      };

      await fs.writeFile(configPath, JSON.stringify(configData), 'utf-8');
      await loadConfig(configPath);

      const cached = getConfig();
      expect(cached.retentionRuns).toBe(15);
    });

    it('should return defaults when no config loaded', () => {
      const config = getConfig();
      expect(config.retentionRuns).toBe(20);
      expect(config.logPageSize).toBe(200);
      expect(config.verification.strict).toBe(true);
    });
  });

  describe('resolveLLMConfig', () => {
    it('should prioritize CLI args over all other sources', () => {
      const cliArgs = {
        provider: 'anthropic',
        model: 'claude-3',
        baseUrl: 'https://cli.example.com',
        apiKey: 'cli-key'
      };

      const env = {
        PATCHMATCH_LLM_PROVIDER: 'openai',
        OPENAI_MODEL: 'gpt-4',
        OPENAI_BASE_URL: 'https://env.example.com',
        OPENAI_API_KEY: 'env-key'
      };

      const configFile: Config = {
        retentionRuns: 20,
        logPageSize: 200,
        verification: { strict: true },
        sync: { enabled: false, basePath: '' },
        mcpServers: [],
        llm: {
          provider: 'cohere',
          model: 'command',
          baseUrl: 'https://config.example.com',
          apiKey: 'config-key',
          stream: false
        }
      };

      const resolved = resolveLLMConfig(cliArgs, env, configFile);

      expect(resolved.provider).toBe('anthropic');
      expect(resolved.model).toBe('claude-3');
      expect(resolved.baseUrl).toBe('https://cli.example.com');
      expect(resolved.apiKey).toBe('cli-key');
    });

    it('should fall back to env vars when CLI args not provided', () => {
      const cliArgs = {};

      const env = {
        PATCHMATCH_LLM_PROVIDER: 'openai',
        OPENAI_MODEL: 'gpt-4',
        OPENAI_BASE_URL: 'https://env.example.com',
        OPENAI_API_KEY: 'env-key'
      };

      const configFile: Config = {
        retentionRuns: 20,
        logPageSize: 200,
        verification: { strict: true },
        sync: { enabled: false, basePath: '' },
        mcpServers: [],
        llm: {
          provider: 'cohere',
          model: 'command',
          baseUrl: 'https://config.example.com',
          apiKey: 'config-key',
          stream: false
        }
      };

      const resolved = resolveLLMConfig(cliArgs, env, configFile);

      expect(resolved.provider).toBe('openai');
      expect(resolved.model).toBe('gpt-4');
      expect(resolved.baseUrl).toBe('https://env.example.com');
      expect(resolved.apiKey).toBe('env-key');
    });

    it('should fall back to config file when CLI and env not provided', () => {
      const cliArgs = {};
      const env = {};

      const configFile: Config = {
        retentionRuns: 20,
        logPageSize: 200,
        verification: { strict: true },
        sync: { enabled: false, basePath: '' },
        mcpServers: [],
        llm: {
          provider: 'cohere',
          model: 'command',
          baseUrl: 'https://config.example.com',
          apiKey: 'config-key',
          stream: true
        }
      };

      const resolved = resolveLLMConfig(cliArgs, env, configFile);

      expect(resolved.provider).toBe('cohere');
      expect(resolved.model).toBe('command');
      expect(resolved.baseUrl).toBe('https://config.example.com');
      expect(resolved.apiKey).toBe('config-key');
      expect(resolved.stream).toBe(true);
    });

    it('should use defaults when no sources provide values', () => {
      const cliArgs = {};
      const env = {};

      const resolved = resolveLLMConfig(cliArgs, env);

      expect(resolved.provider).toBe('openai');
      expect(resolved.model).toBe('gpt-4.1');
      expect(resolved.baseUrl).toBeUndefined();
      expect(resolved.apiKey).toBeUndefined();
      expect(resolved.stream).toBe(true);
    });

    it('should support partial CLI overrides', () => {
      const cliArgs = {
        model: 'gpt-4-turbo'
      };

      const env = {
        OPENAI_API_KEY: 'env-key'
      };

      const configFile: Config = {
        retentionRuns: 20,
        logPageSize: 200,
        verification: { strict: true },
        sync: { enabled: false, basePath: '' },
        mcpServers: [],
        llm: {
          provider: 'openai',
          model: 'gpt-3.5',
          baseUrl: 'https://config.example.com',
          stream: false
        }
      };

      const resolved = resolveLLMConfig(cliArgs, env, configFile);

      expect(resolved.provider).toBe('openai');
      expect(resolved.model).toBe('gpt-4-turbo');
      expect(resolved.baseUrl).toBe('https://config.example.com');
      expect(resolved.apiKey).toBe('env-key');
      expect(resolved.stream).toBe(false);
    });
  });
});
