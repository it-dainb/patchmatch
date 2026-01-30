import type { ContextEntry, Priority } from './types.js';
import { CHARS_PER_TOKEN } from './types.js';

export function estimateTokens(content: string): number {
  if (content.length === 0) return 0;
  return Math.ceil(content.length / CHARS_PER_TOKEN);
}

export function truncateContext(entries: ContextEntry[], maxSize: number): ContextEntry[] {
  const byPriority = new Map<Priority, ContextEntry[]>();
  
  for (const entry of entries) {
    if (!byPriority.has(entry.priority)) {
      byPriority.set(entry.priority, []);
    }
    byPriority.get(entry.priority)!.push(entry);
  }

  for (const [, priorityEntries] of byPriority) {
    priorityEntries.sort((a, b) => b.ts.localeCompare(a.ts));
  }

  const critical = byPriority.get('critical') || [];
  const result: ContextEntry[] = [...critical];
  let currentSize = critical.reduce((sum, e) => sum + e.content.length, 0);

  const priorityOrder: Priority[] = ['high', 'normal', 'low'];
  
  for (const priority of priorityOrder) {
    const priorityEntries = byPriority.get(priority) || [];
    
    for (const entry of priorityEntries) {
      const entrySize = entry.content.length;
      if (currentSize + entrySize <= maxSize) {
        result.push(entry);
        currentSize += entrySize;
      }
    }
  }

  return result;
}
