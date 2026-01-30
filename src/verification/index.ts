export { runGates } from './gates.js';
export { validateStructural } from './structural.js';
export { 
  enforceSerialPatchNodes,
  enforceDagImmutability,
  enforceToolContract
} from './rules.js';
export { checkSemanticConflicts } from './semantic.js';

export type {
  VerificationConfig,
  GateResult,
  GateError,
  GateWarning,
  RuleResult,
  Violation,
  ValidationResult,
  SemanticContext,
  SemanticResult
} from './types.js';
