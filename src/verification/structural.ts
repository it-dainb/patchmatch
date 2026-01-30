import type { ZodSchema } from 'zod';
import type { ValidationResult, GateError } from './types.js';

export function validateStructural(
  output: object,
  schema: ZodSchema
): ValidationResult {
  const parseResult = schema.safeParse(output);
  
  if (parseResult.success) {
    return {
      valid: true,
      errors: []
    };
  }
  
  const errors: GateError[] = parseResult.error.issues.map(issue => ({
    code: issue.code,
    message: issue.message,
    path: issue.path.map(p => String(p))
  }));
  
  return {
    valid: false,
    errors
  };
}
