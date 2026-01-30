import { z } from 'zod';

export const IntentSchema = z.object({
  requestId: z.string(),
  goal: z.string(),
  constraints: z.array(z.string()),
  subsystems: z.array(z.string()),
  acceptance: z.array(z.string())
});

export type Intent = z.infer<typeof IntentSchema>;
