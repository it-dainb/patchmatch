import { z } from 'zod';

export const NodeSummarySchema = z.object({
  nodeId: z.string(),
  state: z.string(),
  type: z.string(),
  updatedAt: z.string()
});

export const StatusSummarySchema = z.object({
  ready: z.number(),
  running: z.number(),
  blocked: z.number(),
  completed: z.number(),
  error: z.number()
});

export const StatusJSONSchema = z.object({
  version: z.literal('v1'),
  runId: z.string(),
  dagVersion: z.string(),
  summary: StatusSummarySchema,
  nodes: z.array(NodeSummarySchema)
});

export type NodeSummary = z.infer<typeof NodeSummarySchema>;
export type StatusSummary = z.infer<typeof StatusSummarySchema>;
export type StatusJSON = z.infer<typeof StatusJSONSchema>;
