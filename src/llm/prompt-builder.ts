import { ContextRegistry } from '../context/registry.js';
import type { LLMMessage } from '../contracts/llm.schema.js';
import { getSystemPrompt, type SystemPromptConfig } from './system-prompt.js';

export function buildMessages(
  sessionId: string,
  userMessage: string,
  contextRegistry: ContextRegistry,
  config?: SystemPromptConfig
): LLMMessage[] {
  const prompt = getSystemPrompt(config);
  const injectedMessage = contextRegistry.inject(sessionId, { role: 'user', content: userMessage });
  
  return [
    { role: 'system', content: prompt },
    { role: 'user', content: injectedMessage.content }
  ];
}
