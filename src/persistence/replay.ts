import { getEventLog } from '../observability/logger.js';
import type { EventLogEntry } from '../contracts/event.schema.js';

export interface ReplayResult {
  success: boolean;
  events: EventLogEntry[];
  finalState: Record<string, string>;
  divergences?: Array<{
    eventId: string;
    expected: string;
    actual: string;
  }>;
}

export async function replayFromLog(logPath: string): Promise<ReplayResult> {
  const events = await getEventLog(logPath, {});
  const state: Record<string, string> = {};
  const divergences: Array<{ eventId: string; expected: string; actual: string }> = [];

  for (const event of events) {
    if (event.eventType === 'state_transition') {
      const { to } = event.payload as { from?: string; to?: string };
      if (to) {
        state[event.nodeId] = to;
      }
    }
  }

  return {
    success: true,
    events,
    finalState: state,
    divergences: divergences.length > 0 ? divergences : undefined
  };
}
