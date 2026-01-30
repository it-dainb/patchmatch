import { promises as fs } from 'fs';
import { Config, ConfigSchema, LLMConfig, LLMConfigSchema } from '../contracts/config.schema.js';

let cachedConfig: Config | null = null;

const defaultConfig: Config = {
  retentionRuns: 20,
  logPageSize: 200,
  verification: {
    strict: true
  },
  sync: {
    enabled: false,
    basePath: ''
  },
  mcpServers: []
};

export async function loadConfig(configPath: string): Promise<Config> {
  try {
    const content = await fs.readFile(configPath, 'utf-8');
    const parsed = JSON.parse(content);
    const config = ConfigSchema.parse({ ...defaultConfig, ...parsed });
    cachedConfig = config;
    return config;
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      cachedConfig = defaultConfig;
      return defaultConfig;
    }
    throw error;
  }
}

export function getConfig(): Config {
  return cachedConfig || defaultConfig;
}

export function resetConfig(): void {
  cachedConfig = null;
}

export interface LLMCliArgs {
  provider?: string;
  model?: string;
  baseUrl?: string;
  apiKey?: string;
}

export function resolveLLMConfig(
  cliArgs: LLMCliArgs,
  env: NodeJS.ProcessEnv,
  configFile?: Config
): LLMConfig {
  // CLI > env > config file precedence
  const provider = cliArgs.provider ?? 
                   env.PATCHMATCH_LLM_PROVIDER ?? 
                   configFile?.llm?.provider ?? 
                   'openai';

  const model = cliArgs.model ?? 
                env.OPENAI_MODEL ?? 
                configFile?.llm?.model ?? 
                'gpt-4.1';

  const baseUrl = cliArgs.baseUrl ?? 
                  env.OPENAI_BASE_URL ?? 
                  configFile?.llm?.baseUrl;

  const apiKey = cliArgs.apiKey ?? 
                 env.OPENAI_API_KEY ?? 
                 configFile?.llm?.apiKey;

  const stream = configFile?.llm?.stream ?? true;

  return LLMConfigSchema.parse({
    provider,
    model,
    baseUrl,
    apiKey,
    stream
  });
}
