import type {
  LLMConfig,
  LLMMessage,
  LLMResponse,
  LLMStreamEvent
} from '../contracts/llm.schema.js';

export interface ToolDefinition {
  name: string;
  description?: string;
  inputSchema: Record<string, unknown>;
}

export type LLMProviderConfig = LLMConfig;

export interface LLMProvider {
  complete(
    messages: LLMMessage[],
    tools: ToolDefinition[],
    config: LLMProviderConfig
  ): Promise<LLMResponse>;

  stream(
    messages: LLMMessage[],
    tools: ToolDefinition[],
    config: LLMProviderConfig
  ): AsyncIterable<LLMStreamEvent>;
}
