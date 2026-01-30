import { z } from 'zod';

export const CLIErrorSchema = z.object({
  code: z.number().int(),
  message: z.string(),
  data: z.object({
    issues: z.array(z.object({}).passthrough())
  }).optional()
});

export const CLIErrorEnvelopeSchema = z.object({
  error: CLIErrorSchema
});

export const RecoveryJSONSchema = z.object({
  version: z.literal('v1'),
  ok: z.boolean(),
  action: z.string(),
  nodeId: z.string().optional(),
  error: CLIErrorSchema.optional()
});

export type CLIError = z.infer<typeof CLIErrorSchema>;
export type CLIErrorEnvelope = z.infer<typeof CLIErrorEnvelopeSchema>;
export type RecoveryJSON = z.infer<typeof RecoveryJSONSchema>;
