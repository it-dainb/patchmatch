import { describe, test, expect, beforeEach } from 'vitest';
import { ContextRegistry } from './registry.js';
import type { ContextEntry, Message, Priority } from './types.js';
import { truncateContext, estimateTokens } from './truncation.js';

describe('Context Types and Constants', () => {
  test('Priority values match specification', () => {
    const priorities: Record<Priority, number> = {
      'critical': 0,
      'high': 1,
      'normal': 2,
      'low': 3
    };
    
    expect(priorities.critical).toBe(0);
    expect(priorities.high).toBe(1);
    expect(priorities.normal).toBe(2);
    expect(priorities.low).toBe(3);
  });
});

describe('Token Estimation', () => {
  test('estimateTokens uses 3.5 chars per token heuristic', () => {
    const content = 'a'.repeat(350); // 350 chars
    const tokens = estimateTokens(content);
    expect(tokens).toBe(100); // 350 / 3.5 = 100
  });

  test('estimateTokens rounds up for partial tokens', () => {
    const content = 'a'.repeat(10); // 10 chars
    const tokens = estimateTokens(content);
    expect(tokens).toBe(3); // 10 / 3.5 = 2.857... rounded up to 3
  });

  test('estimateTokens handles empty string', () => {
    expect(estimateTokens('')).toBe(0);
  });
});

describe('Context Truncation', () => {
  test('truncateContext removes entries when exceeding maxSize', () => {
    const entries: ContextEntry[] = [
      { id: '1', source: 'test', priority: 'low', ts: '2024-01-01T00:00:00Z', content: 'a'.repeat(1000) },
      { id: '2', source: 'test', priority: 'high', ts: '2024-01-01T00:00:00Z', content: 'b'.repeat(1000) }
    ];
    
    const maxSize = 1500; // Only room for ~1 entry
    const truncated = truncateContext(entries, maxSize);
    
    // Should keep high priority, remove low priority
    expect(truncated.length).toBe(1);
    expect(truncated[0].priority).toBe('high');
  });

  test('truncateContext removes lowest priority first', () => {
    const entries: ContextEntry[] = [
      { id: '1', source: 'test', priority: 'critical', ts: '2024-01-01T00:00:00Z', content: 'a'.repeat(1000) },
      { id: '2', source: 'test', priority: 'normal', ts: '2024-01-01T00:00:00Z', content: 'b'.repeat(1000) },
      { id: '3', source: 'test', priority: 'low', ts: '2024-01-01T00:00:00Z', content: 'c'.repeat(1000) }
    ];
    
    const maxSize = 2500; // Room for 2 entries
    const truncated = truncateContext(entries, maxSize);
    
    expect(truncated.length).toBe(2);
    expect(truncated.find(e => e.priority === 'critical')).toBeDefined();
    expect(truncated.find(e => e.priority === 'normal')).toBeDefined();
    expect(truncated.find(e => e.priority === 'low')).toBeUndefined();
  });

  test('truncateContext removes oldest first within same priority', () => {
    const entries: ContextEntry[] = [
      { id: '1', source: 'test', priority: 'normal', ts: '2024-01-01T00:00:00Z', content: 'a'.repeat(1000) },
      { id: '2', source: 'test', priority: 'normal', ts: '2024-01-01T01:00:00Z', content: 'b'.repeat(1000) },
      { id: '3', source: 'test', priority: 'normal', ts: '2024-01-01T02:00:00Z', content: 'c'.repeat(1000) }
    ];
    
    const maxSize = 2500; // Room for 2 entries
    const truncated = truncateContext(entries, maxSize);
    
    expect(truncated.length).toBe(2);
    // Should keep newer entries (id 2 and 3)
    expect(truncated.find(e => e.id === '1')).toBeUndefined();
    expect(truncated.find(e => e.id === '2')).toBeDefined();
    expect(truncated.find(e => e.id === '3')).toBeDefined();
  });

  test('truncateContext never removes critical entries', () => {
    const entries: ContextEntry[] = [
      { id: '1', source: 'test', priority: 'critical', ts: '2024-01-01T00:00:00Z', content: 'a'.repeat(10000) },
      { id: '2', source: 'test', priority: 'low', ts: '2024-01-01T00:00:00Z', content: 'b'.repeat(1000) }
    ];
    
    const maxSize = 5000; // Not enough for both
    const truncated = truncateContext(entries, maxSize);
    
    // Critical entry must be preserved even if it exceeds budget
    expect(truncated.find(e => e.priority === 'critical')).toBeDefined();
    expect(truncated.find(e => e.priority === 'low')).toBeUndefined();
  });

  test('truncateContext returns all entries when under budget', () => {
    const entries: ContextEntry[] = [
      { id: '1', source: 'test', priority: 'normal', ts: '2024-01-01T00:00:00Z', content: 'a'.repeat(100) },
      { id: '2', source: 'test', priority: 'low', ts: '2024-01-01T00:00:00Z', content: 'b'.repeat(100) }
    ];
    
    const maxSize = 10000; // Plenty of room
    const truncated = truncateContext(entries, maxSize);
    
    expect(truncated.length).toBe(2);
  });
});

describe('ContextRegistry', () => {
  let registry: ContextRegistry;

  beforeEach(() => {
    registry = new ContextRegistry();
  });

  describe('register', () => {
    test('registers context entry for session', () => {
      const entry: ContextEntry = {
        id: 'test-1',
        source: 'test-source',
        priority: 'normal',
        ts: '2024-01-01T00:00:00Z',
        content: 'test content'
      };

      registry.register('session-1', entry);
      
      const pending = registry.getPending('session-1');
      expect(pending.entries.length).toBe(1);
      expect(pending.entries[0]).toEqual(entry);
    });

    test('registers multiple entries for same session', () => {
      const entry1: ContextEntry = {
        id: 'test-1',
        source: 'source1',
        priority: 'normal',
        ts: '2024-01-01T00:00:00Z',
        content: 'content 1'
      };
      const entry2: ContextEntry = {
        id: 'test-2',
        source: 'source2',
        priority: 'high',
        ts: '2024-01-01T00:01:00Z',
        content: 'content 2'
      };

      registry.register('session-1', entry1);
      registry.register('session-1', entry2);
      
      const pending = registry.getPending('session-1');
      expect(pending.entries.length).toBe(2);
    });

    test('keeps sessions isolated', () => {
      const entry1: ContextEntry = {
        id: 'test-1',
        source: 'source1',
        priority: 'normal',
        ts: '2024-01-01T00:00:00Z',
        content: 'session 1 content'
      };
      const entry2: ContextEntry = {
        id: 'test-2',
        source: 'source2',
        priority: 'high',
        ts: '2024-01-01T00:01:00Z',
        content: 'session 2 content'
      };

      registry.register('session-1', entry1);
      registry.register('session-2', entry2);
      
      expect(registry.getPending('session-1').entries.length).toBe(1);
      expect(registry.getPending('session-2').entries.length).toBe(1);
      expect(registry.getPending('session-1').entries[0].content).toBe('session 1 content');
      expect(registry.getPending('session-2').entries[0].content).toBe('session 2 content');
    });

    test('deduplicates by source:id key, preserving first occurrence', () => {
      const entry1: ContextEntry = {
        id: 'test-1',
        source: 'source1',
        priority: 'normal',
        ts: '2024-01-01T00:00:00Z',
        content: 'first content'
      };
      const entry2: ContextEntry = {
        id: 'test-1',
        source: 'source1',
        priority: 'high',
        ts: '2024-01-01T00:01:00Z',
        content: 'second content'
      };

      registry.register('session-1', entry1);
      registry.register('session-1', entry2);
      
      const pending = registry.getPending('session-1');
      expect(pending.entries.length).toBe(1);
      expect(pending.entries[0].content).toBe('first content');
      expect(pending.entries[0].priority).toBe('normal');
    });
  });

  describe('getPending', () => {
    test('returns empty context for new session', () => {
      const pending = registry.getPending('new-session');
      expect(pending.entries.length).toBe(0);
      expect(pending.totalSize).toBe(0);
    });

    test('returns entries sorted by priority then timestamp', () => {
      const entries: ContextEntry[] = [
        { id: '1', source: 's1', priority: 'low', ts: '2024-01-01T00:00:00Z', content: 'low 1' },
        { id: '2', source: 's2', priority: 'critical', ts: '2024-01-01T00:02:00Z', content: 'critical 2' },
        { id: '3', source: 's3', priority: 'high', ts: '2024-01-01T00:01:00Z', content: 'high 1' },
        { id: '4', source: 's4', priority: 'critical', ts: '2024-01-01T00:00:00Z', content: 'critical 1' },
        { id: '5', source: 's5', priority: 'normal', ts: '2024-01-01T00:00:00Z', content: 'normal 1' },
        { id: '6', source: 's6', priority: 'high', ts: '2024-01-01T00:00:00Z', content: 'high 0' }
      ];

      entries.forEach(e => registry.register('session-1', e));
      
      const pending = registry.getPending('session-1');
      
      // Expected order:
      // 1. critical (ts: 00:00:00) - id 4
      // 2. critical (ts: 00:02:00) - id 2
      // 3. high (ts: 00:00:00) - id 6
      // 4. high (ts: 00:01:00) - id 3
      // 5. normal (ts: 00:00:00) - id 5
      // 6. low (ts: 00:00:00) - id 1
      
      expect(pending.entries[0].id).toBe('4');
      expect(pending.entries[1].id).toBe('2');
      expect(pending.entries[2].id).toBe('6');
      expect(pending.entries[3].id).toBe('3');
      expect(pending.entries[4].id).toBe('5');
      expect(pending.entries[5].id).toBe('1');
    });

    test('calculates totalSize correctly', () => {
      const entries: ContextEntry[] = [
        { id: '1', source: 's1', priority: 'normal', ts: '2024-01-01T00:00:00Z', content: 'a'.repeat(100) },
        { id: '2', source: 's2', priority: 'high', ts: '2024-01-01T00:00:00Z', content: 'b'.repeat(200) }
      ];

      entries.forEach(e => registry.register('session-1', e));
      
      const pending = registry.getPending('session-1');
      expect(pending.totalSize).toBe(300); // 100 + 200 chars
    });

    test('applies truncation when exceeding 50KB', () => {
      const largeContent = 'a'.repeat(30000); // 30KB each
      const entries: ContextEntry[] = [
        { id: '1', source: 's1', priority: 'low', ts: '2024-01-01T00:00:00Z', content: largeContent },
        { id: '2', source: 's2', priority: 'high', ts: '2024-01-01T00:00:00Z', content: largeContent }
      ];

      entries.forEach(e => registry.register('session-1', e));
      
      const pending = registry.getPending('session-1');
      
      // Should truncate to stay under 50KB (35KB target = 50KB * 0.7)
      expect(pending.totalSize).toBeLessThanOrEqual(35000);
      // Should keep high priority entry
      expect(pending.entries.find(e => e.priority === 'high')).toBeDefined();
    });
  });

  describe('inject', () => {
    test('prepends context to message content', () => {
      const entry: ContextEntry = {
        id: 'test-1',
        source: 'test-source',
        priority: 'normal',
        ts: '2024-01-01T00:00:00Z',
        content: 'context content'
      };

      registry.register('session-1', entry);
      
      const message: Message = {
        role: 'user',
        content: 'original message'
      };

      const injected = registry.inject('session-1', message);
      
      expect(injected.role).toBe('user');
      expect(injected.content).toContain('[Context]');
      expect(injected.content).toContain('context content');
      expect(injected.content).toContain('[/Context]');
      expect(injected.content).toContain('original message');
      expect(injected.content.indexOf('[Context]')).toBeLessThan(injected.content.indexOf('original message'));
    });

    test('formats multiple context entries correctly', () => {
      const entries: ContextEntry[] = [
        { id: '1', source: 's1', priority: 'high', ts: '2024-01-01T00:00:00Z', content: 'first context' },
        { id: '2', source: 's2', priority: 'normal', ts: '2024-01-01T00:00:00Z', content: 'second context' }
      ];

      entries.forEach(e => registry.register('session-1', e));
      
      const message: Message = { role: 'user', content: 'user message' };
      const injected = registry.inject('session-1', message);
      
      expect(injected.content).toContain('first context');
      expect(injected.content).toContain('second context');
      expect(injected.content).toMatch(/\[Context\][\s\S]*first context[\s\S]*second context[\s\S]*\[\/Context\]/);
    });

    test('returns original message when no context pending', () => {
      const message: Message = { role: 'user', content: 'original message' };
      const injected = registry.inject('session-1', message);
      
      expect(injected).toEqual(message);
    });

    test('preserves message role', () => {
      const entry: ContextEntry = {
        id: 'test-1',
        source: 'test-source',
        priority: 'normal',
        ts: '2024-01-01T00:00:00Z',
        content: 'context'
      };

      registry.register('session-1', entry);
      
      const assistantMessage: Message = { role: 'assistant', content: 'response' };
      const injected = registry.inject('session-1', assistantMessage);
      
      expect(injected.role).toBe('assistant');
    });
  });

  describe('consume', () => {
    test('clears pending context for session', () => {
      const entry: ContextEntry = {
        id: 'test-1',
        source: 'test-source',
        priority: 'normal',
        ts: '2024-01-01T00:00:00Z',
        content: 'test content'
      };

      registry.register('session-1', entry);
      expect(registry.getPending('session-1').entries.length).toBe(1);
      
      registry.consume('session-1');
      
      const pending = registry.getPending('session-1');
      expect(pending.entries.length).toBe(0);
      expect(pending.totalSize).toBe(0);
    });

    test('only clears specified session', () => {
      const entry1: ContextEntry = {
        id: 'test-1',
        source: 'source1',
        priority: 'normal',
        ts: '2024-01-01T00:00:00Z',
        content: 'content 1'
      };
      const entry2: ContextEntry = {
        id: 'test-2',
        source: 'source2',
        priority: 'normal',
        ts: '2024-01-01T00:00:00Z',
        content: 'content 2'
      };

      registry.register('session-1', entry1);
      registry.register('session-2', entry2);
      
      registry.consume('session-1');
      
      expect(registry.getPending('session-1').entries.length).toBe(0);
      expect(registry.getPending('session-2').entries.length).toBe(1);
    });

    test('is idempotent', () => {
      const entry: ContextEntry = {
        id: 'test-1',
        source: 'test-source',
        priority: 'normal',
        ts: '2024-01-01T00:00:00Z',
        content: 'test content'
      };

      registry.register('session-1', entry);
      
      registry.consume('session-1');
      registry.consume('session-1');
      registry.consume('session-1');
      
      const pending = registry.getPending('session-1');
      expect(pending.entries.length).toBe(0);
    });
  });

  describe('Integration: Full workflow', () => {
    test('complete register -> inject -> consume cycle', () => {
      // Register context
      const entries: ContextEntry[] = [
        { id: '1', source: 'agents', priority: 'critical', ts: '2024-01-01T00:00:00Z', content: 'AGENTS.md content' },
        { id: '2', source: 'readme', priority: 'normal', ts: '2024-01-01T00:01:00Z', content: 'README.md content' },
        { id: '3', source: 'task', priority: 'high', ts: '2024-01-01T00:02:00Z', content: 'Current task description' }
      ];

      entries.forEach(e => registry.register('session-1', e));

      // Verify pending context
      const pending = registry.getPending('session-1');
      expect(pending.entries.length).toBe(3);
      expect(pending.entries[0].priority).toBe('critical');

      // Inject into message
      const message: Message = { role: 'user', content: 'How do I implement feature X?' };
      const injected = registry.inject('session-1', message);
      
      expect(injected.content).toContain('AGENTS.md content');
      expect(injected.content).toContain('Current task description');
      expect(injected.content).toContain('README.md content');
      expect(injected.content).toContain('How do I implement feature X?');

      // Consume context
      registry.consume('session-1');
      
      const afterConsume = registry.getPending('session-1');
      expect(afterConsume.entries.length).toBe(0);

      // Can register new context after consume
      const newEntry: ContextEntry = {
        id: '4',
        source: 'new',
        priority: 'normal',
        ts: '2024-01-01T00:03:00Z',
        content: 'New context'
      };
      
      registry.register('session-1', newEntry);
      expect(registry.getPending('session-1').entries.length).toBe(1);
    });
  });
});
