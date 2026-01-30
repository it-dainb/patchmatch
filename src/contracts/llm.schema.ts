import { z } from 'zod';

export const LLMRoleSchema = z.enum(['system', 'user', 'assistant', 'tool']);

// Tool-call arguments are raw JSON strings until parsed.
export const LLMToolCallSchema = z.object({
  id: z.string(),
  name: z.string(),
  arguments: z.string()
});

export const LLMToolResultSchema = z.object({
  tool_call_id: z.string(),
  content: z.string()
});

const SystemMessageSchema = z.object({
  role: z.literal('system'),
  content: z.string()
});

const UserMessageSchema = z.object({
  role: z.literal('user'),
  content: z.string()
});

const AssistantMessageSchema = z.object({
  role: z.literal('assistant'),
  content: z.string().optional(),
  toolCalls: z.array(LLMToolCallSchema).optional()
});

const ToolMessageSchema = LLMToolResultSchema.extend({
  role: z.literal('tool')
});

export const LLMMessageSchema = z.discriminatedUnion('role', [
  SystemMessageSchema,
  UserMessageSchema,
  AssistantMessageSchema,
  ToolMessageSchema
]);

export const LLMUsageSchema = z.object({
  inputTokens: z.number().int().nonnegative(),
  outputTokens: z.number().int().nonnegative(),
  totalTokens: z.number().int().nonnegative().optional()
});

export const LLMResponseSchema = z.object({
  id: z.string(),
  model: z.string(),
  messages: z.array(LLMMessageSchema),
  toolCalls: z.array(LLMToolCallSchema).optional(),
  toolResults: z.array(LLMToolResultSchema).optional(),
  finishReason: z.string().optional(),
  usage: LLMUsageSchema.optional()
});

/**
 * OpenAI Responses API (v1) is the target for provider adapters.
 *
 * Streaming buffer rules:
 * - Buffer tool-call arguments until full JSON complete.
 * - Done signal: `response.function_call_arguments.done`.
 * - Delta accumulation: concatenate `response.function_call_arguments.delta`.
 * - Multiple calls tracked by `call_id` from `response.output_item.added`.
 * - On invalid JSON: reject tool call with `schema_validation` error class.
 */
export const LLMStreamEventSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('content_delta'),
    delta: z.string()
  }),
  z.object({
    type: z.literal('tool_call_delta'),
    callId: z.string(),
    name: z.string().optional(),
    argumentsDelta: z.string()
  }),
  z.object({
    type: z.literal('tool_call_done'),
    callId: z.string(),
    toolCall: LLMToolCallSchema
  }),
  z.object({
    type: z.literal('done'),
    response: LLMResponseSchema.optional()
  })
]);

export const LLMConfigSchema = z.object({
  provider: z.string(),
  model: z.string(),
  baseUrl: z.string(),
  apiKey: z.string(),
  stream: z.boolean()
});

export type LLMRole = z.infer<typeof LLMRoleSchema>;
export type LLMToolCall = z.infer<typeof LLMToolCallSchema>;
export type LLMToolResult = z.infer<typeof LLMToolResultSchema>;
export type LLMMessage = z.infer<typeof LLMMessageSchema>;
export type LLMUsage = z.infer<typeof LLMUsageSchema>;
export type LLMResponse = z.infer<typeof LLMResponseSchema>;
export type LLMStreamEvent = z.infer<typeof LLMStreamEventSchema>;
export type LLMConfig = z.infer<typeof LLMConfigSchema>;
