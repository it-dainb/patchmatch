import { z } from 'zod';

export const LogEventSchema = z.object({
  eventId: z.string(),
  ts: z.string(),
  type: z.string(),
  nodeId: z.string().optional(),
  payload: z.object({}).passthrough()
});

export const LogsJSONSchema = z.object({
  version: z.literal('v1'),
  runId: z.string(),
  cursor: z.string().nullable(),
  events: z.array(LogEventSchema)
});

export type LogEvent = z.infer<typeof LogEventSchema>;
export type LogsJSON = z.infer<typeof LogsJSONSchema>;
