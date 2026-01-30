import { z } from 'zod';

export const EventTypeSchema = z.enum([
  'state_transition',
  'tool_call',
  'tool_result',
  'agent_call',
  'agent_result',
  'error',
  'recovery',
  'snapshot'
]);

export const CapturedInputsSchema = z.object({
  clock: z.string(),
  seed: z.number(),
  toolVersion: z.string()
});

export const EventLogEntrySchema = z.object({
  eventId: z.string(),
  ts: z.string(),
  runId: z.string(),
  nodeId: z.string(),
  eventType: EventTypeSchema,
  payload: z.object({}).passthrough(),
  capturedInputs: CapturedInputsSchema,
  version: z.literal('v1')
});

export type EventType = z.infer<typeof EventTypeSchema>;
export type CapturedInputs = z.infer<typeof CapturedInputsSchema>;
export type EventLogEntry = z.infer<typeof EventLogEntrySchema>;
