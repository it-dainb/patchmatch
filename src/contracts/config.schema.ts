import { z } from 'zod';

export const MCPServerConfigSchema = z.object({
  id: z.string(),
  transport: z.enum(['stdio', 'sse', 'websocket']),
  command: z.string(),
  args: z.array(z.string()).optional(),
  timeoutMs: z.number().int().positive().optional()
});

export const LLMConfigSchema = z.object({
  provider: z.string().default('openai'),
  model: z.string().default('gpt-4.1'),
  baseUrl: z.string().optional(),
  apiKey: z.string().optional(),
  stream: z.boolean().default(true)
});

export const ConfigSchema = z.object({
  retentionRuns: z.number().int().positive().default(20),
  logPageSize: z.number().int().positive().default(200),
  verification: z.object({
    strict: z.boolean().default(true)
  }),
  sync: z.object({
    enabled: z.boolean(),
    basePath: z.string()
  }),
  mcpServers: z.array(MCPServerConfigSchema),
  llm: LLMConfigSchema.optional()
});

export type MCPServerConfig = z.infer<typeof MCPServerConfigSchema>;
export type LLMConfig = z.infer<typeof LLMConfigSchema>;
export type Config = z.infer<typeof ConfigSchema>;
