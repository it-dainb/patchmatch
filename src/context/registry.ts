import type { ContextEntry, PendingContext, Message } from './types.js';
import { MAX_ARTIFACT_SIZE, TARGET_RATIO, PRIORITY_VALUES } from './types.js';
import { truncateContext } from './truncation.js';

export class ContextRegistry {
  private sessions: Map<string, Map<string, ContextEntry>> = new Map();

  register(sessionId: string, entry: ContextEntry): void {
    if (!this.sessions.has(sessionId)) {
      this.sessions.set(sessionId, new Map());
    }

    const sessionEntries = this.sessions.get(sessionId)!;
    const key = `${entry.source}:${entry.id}`;

    if (!sessionEntries.has(key)) {
      sessionEntries.set(key, entry);
    }
  }

  getPending(sessionId: string): PendingContext {
    const sessionEntries = this.sessions.get(sessionId);
    
    if (!sessionEntries || sessionEntries.size === 0) {
      return { entries: [], totalSize: 0 };
    }

    let entries = Array.from(sessionEntries.values());

    entries.sort((a, b) => {
      const priorityDiff = PRIORITY_VALUES[a.priority] - PRIORITY_VALUES[b.priority];
      if (priorityDiff !== 0) return priorityDiff;
      return a.ts.localeCompare(b.ts);
    });

    const targetSize = Math.floor(MAX_ARTIFACT_SIZE * TARGET_RATIO);
    const totalSize = entries.reduce((sum, e) => sum + e.content.length, 0);

    if (totalSize > targetSize) {
      entries = truncateContext(entries, targetSize);
    }

    const finalSize = entries.reduce((sum, e) => sum + e.content.length, 0);

    return {
      entries,
      totalSize: finalSize
    };
  }

  inject(sessionId: string, message: Message): Message {
    const pending = this.getPending(sessionId);

    if (pending.entries.length === 0) {
      return message;
    }

    const contextBlock = pending.entries.map(e => e.content).join('\n\n');
    const injectedContent = `[Context]\n${contextBlock}\n[/Context]\n\n${message.content}`;

    return {
      role: message.role,
      content: injectedContent
    };
  }

  consume(sessionId: string): void {
    this.sessions.delete(sessionId);
  }
}
