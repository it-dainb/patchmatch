import { promises as fs } from 'fs';
import path from 'path';
import { EventLogEntry, EventLogEntrySchema, EventType } from '../contracts/event.schema.js';

export interface EventFilter {
  nodeId?: string;
  eventType?: EventType;
}

export async function logEvent(logPath: string, event: EventLogEntry): Promise<void> {
  EventLogEntrySchema.parse(event);
  
  const dir = path.dirname(logPath);
  await fs.mkdir(dir, { recursive: true });
  
  const line = JSON.stringify(event) + '\n';
  await fs.appendFile(logPath, line, 'utf-8');
}

export async function getEventLog(logPath: string, filter: EventFilter): Promise<EventLogEntry[]> {
  try {
    const content = await fs.readFile(logPath, 'utf-8');
    const lines = content.trim().split('\n').filter(line => line.length > 0);
    
    let events = lines.map(line => {
      const parsed = JSON.parse(line);
      return EventLogEntrySchema.parse(parsed);
    });
    
    if (filter.nodeId) {
      events = events.filter(e => e.nodeId === filter.nodeId);
    }
    
    if (filter.eventType) {
      events = events.filter(e => e.eventType === filter.eventType);
    }
    
    return events;
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      return [];
    }
    throw error;
  }
}
