import { describe, it, expect } from 'vitest';
import { ContextRegistry } from '../context/registry.js';
import { buildMessages } from './prompt-builder.js';
import { DEFAULT_SYSTEM_PROMPT } from './system-prompt.js';

describe('prompt-builder', () => {
  it('should include the default system prompt', () => {
    const registry = new ContextRegistry();
    const sessionId = 'test-session';
    const userMessage = 'Hello world';
    
    const messages = buildMessages(sessionId, userMessage, registry);
    
    expect(messages).toHaveLength(2);
    expect(messages[0]).toEqual({ role: 'system', content: DEFAULT_SYSTEM_PROMPT });
    expect(messages[1]).toEqual({ role: 'user', content: userMessage });
  });

  it('should allow overriding the system prompt via config', () => {
    const registry = new ContextRegistry();
    const sessionId = 'test-session';
    const userMessage = 'Hello world';
    const customPrompt = 'You are a helpful assistant.';
    const config = { llm: { systemPrompt: customPrompt } };
    
    const messages = buildMessages(sessionId, userMessage, registry, config);
    
    expect(messages[0].content).toBe(customPrompt);
  });

  it('should inject context from ContextRegistry', () => {
    const registry = new ContextRegistry();
    const sessionId = 'test-session';
    const userMessage = 'What is in the file?';
    
    registry.register(sessionId, {
      id: 'f1',
      source: 'file',
      content: 'File content 123',
      priority: 'high',
      ts: new Date().toISOString()
    });
    
    const messages = buildMessages(sessionId, userMessage, registry);
    
    expect(messages[1].content).toContain('[Context]');
    expect(messages[1].content).toContain('File content 123');
    expect(messages[1].content).toContain('What is in the file?');
  });

  it('should contain key sections in default system prompt', () => {
    expect(DEFAULT_SYSTEM_PROMPT).toContain('You are PatchMatch');
    expect(DEFAULT_SYSTEM_PROMPT).toContain('## Your Capabilities');
    expect(DEFAULT_SYSTEM_PROMPT).toContain('## Constraints');
    expect(DEFAULT_SYSTEM_PROMPT).toContain('## Output Format');
    expect(DEFAULT_SYSTEM_PROMPT).toContain('read-only, write-single, write-scoped, write-full');
  });
});
