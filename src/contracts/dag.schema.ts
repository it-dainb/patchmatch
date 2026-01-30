import { z } from 'zod';
import { NodeSchema } from './node.schema.js';

export const EdgeSchema = z.object({
  from: z.string(),
  to: z.string()
});

export const DAGSchema = z.object({
  version: z.string(),
  nodes: z.array(NodeSchema),
  edges: z.array(EdgeSchema)
});

export type Edge = z.infer<typeof EdgeSchema>;
export type DAG = z.infer<typeof DAGSchema>;
