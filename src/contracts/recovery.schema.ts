import { z } from 'zod';

export const RecoveryActionSchema = z.enum([
  'resume',
  'retry',
  'replan',
  'rollback',
  'abort'
]);

export const RecoveryIntentSchema = z.object({
  runId: z.string(),
  nodeId: z.string().optional(),
  action: RecoveryActionSchema,
  reason: z.string().optional()
});

export type RecoveryAction = z.infer<typeof RecoveryActionSchema>;
export type RecoveryIntent = z.infer<typeof RecoveryIntentSchema>;
