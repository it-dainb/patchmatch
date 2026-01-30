import { z } from 'zod';

export const ToolRequestSchema = z.object({
  toolId: z.string(),
  args: z.object({}).passthrough(),
  ctx: z.object({}).passthrough(),
  timeoutMs: z.number().int().positive(),
  abortSignalId: z.string().optional()
});

export const ToolResultSchema = z.object({
  toolId: z.string(),
  ok: z.boolean(),
  data: z.unknown().optional(),
  content: z.array(z.object({
    type: z.string(),
    text: z.string().optional()
  }).passthrough()).optional(),
  structuredContent: z.unknown().optional(),
  stdout: z.string().optional(),
  stderr: z.string().optional(),
  durationMs: z.number(),
  artifacts: z.array(z.object({
    path: z.string(),
    type: z.string()
  }).passthrough()).optional(),
  errorClass: z.string().optional()
});

export type ToolRequest = z.infer<typeof ToolRequestSchema>;
export type ToolResult = z.infer<typeof ToolResultSchema>;
