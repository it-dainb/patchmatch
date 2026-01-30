import { z } from 'zod';
import { StateSchema } from './fsm.schema.js';

export const NodeTypeSchema = z.enum(['patch', 'analysis']);

export const NodeSchema = z.object({
  nodeId: z.string(),
  type: NodeTypeSchema,
  state: StateSchema,
  deps: z.array(z.string()),
  payload: z.object({}).passthrough()
});

export type Node = z.infer<typeof NodeSchema>;
