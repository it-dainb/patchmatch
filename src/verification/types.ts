/**
 * Verification Types
 * 
 * Type definitions for the verification subsystem including gate results,
 * rule violations, and configuration.
 */

export interface VerificationConfig {
  strict: boolean;
}

export interface GateError {
  code: string;
  message: string;
  path?: string[];
  nodeId?: string;
}

export interface GateWarning {
  code: string;
  message: string;
  path?: string[];
  nodeId?: string;
}

export interface GateResult {
  passed: boolean;
  errors: GateError[];
  warnings: GateWarning[];
}

export interface Violation {
  code: string;
  message: string;
  severity: 'error' | 'warning';
  nodeId?: string;
  metadata?: Record<string, unknown>;
}

export interface RuleResult {
  passed: boolean;
  violations: Violation[];
}

export interface ValidationResult {
  valid: boolean;
  errors: GateError[];
}

export interface SemanticContext {
  // Placeholder for semantic analysis context
  // Will be expanded when semantic checking is implemented
  [key: string]: unknown;
}

export interface SemanticResult {
  hasConflicts: boolean;
  conflicts: Array<{
    type: string;
    message: string;
    sections?: string[];
  }>;
}
