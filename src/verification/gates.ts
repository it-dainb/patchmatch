import type { ZodSchema } from 'zod';
import type { Node } from '../contracts/node.schema.js';
import type { VerificationConfig, GateResult, GateError, GateWarning } from './types.js';
import { validateStructural } from './structural.js';
import { checkSemanticConflicts } from './semantic.js';

export function runGates(
  node: Node,
  output: object,
  config: VerificationConfig,
  schema: ZodSchema
): GateResult {
  const errors: GateError[] = [];
  const warnings: GateWarning[] = [];
  
  const structuralResult = validateStructural(output, schema);
  
  if (!structuralResult.valid) {
    errors.push({
      code: 'STRUCTURAL_VALIDATION_FAILED',
      message: 'Output does not match required schema',
      nodeId: node.nodeId
    });
    
    errors.push(...structuralResult.errors);
    
    return {
      passed: false,
      errors,
      warnings
    };
  }
  
  const semanticResult = checkSemanticConflicts(output, {});
  
  if (semanticResult.hasConflicts) {
    for (const conflict of semanticResult.conflicts) {
      errors.push({
        code: 'SEMANTIC_CONFLICT',
        message: conflict.message,
        nodeId: node.nodeId
      });
    }
  }
  
  const hasErrors = errors.length > 0;
  const hasWarnings = warnings.length > 0;
  
  if (config.strict && hasWarnings && !hasErrors) {
    return {
      passed: false,
      errors,
      warnings
    };
  }
  
  return {
    passed: !hasErrors,
    errors,
    warnings
  };
}
