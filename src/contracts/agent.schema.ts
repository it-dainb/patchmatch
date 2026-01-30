import { z } from 'zod';

export const AuthorityScopeSchema = z.enum([
  'read-only',
  'write-single',
  'write-scoped',
  'write-full'
]);

export const ContextPayloadSchema = z.object({
  subsystems: z.array(z.string()),
  relatedFiles: z.array(z.string()).optional(),
  constraints: z.array(z.string()).optional(),
  previousAttempts: z.array(z.object({
    nodeId: z.string(),
    error: z.string()
  })).optional()
}).passthrough();

export const AgentContractSchema = z.object({
  nodeId: z.string(),
  taskDescription: z.string(),
  context: ContextPayloadSchema,
  authorityScope: AuthorityScopeSchema,
  timeout: z.number().int().positive(),
  outputSchema: z.any()
});

export type AuthorityScope = z.infer<typeof AuthorityScopeSchema>;
export type ContextPayload = z.infer<typeof ContextPayloadSchema>;
export type AgentContract = z.infer<typeof AgentContractSchema>;
