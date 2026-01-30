import type { SemanticContext, SemanticResult } from './types.js';

export function checkSemanticConflicts(
  _output: object,
  _context: SemanticContext
): SemanticResult {
  return {
    hasConflicts: false,
    conflicts: []
  };
}
