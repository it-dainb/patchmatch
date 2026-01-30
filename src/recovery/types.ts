/**
 * Recovery Engine Types
 * 
 * Defines the type system for deterministic error recovery in PatchMatch.
 * Based on ARCHITECTURE.md §8 - Failure Taxonomy and Recovery Mapping
 */

/**
 * Error classification codes (JSON-RPC mapping from specification)
 */
export type ErrorClassCode =
  | 'network_timeout'      // Class 1: -32001
  | 'resource_contention'  // Class 2: -32002
  | 'schema_validation'    // Class 3: -32602
  | 'unsupported_env'      // Class 4: -32004
  | 'state_sync'           // Class 5: -32005
  | 'runaway_loop'         // Class 6: -32006
  | 'permission_blocked'   // Class 7: -32007
  | 'missing_info';        // Class 8: -32008

/**
 * Classified error with standardized structure
 */
export interface ErrorClass {
  /** Failure class (1-8) */
  class: number;
  /** Error code from ErrorClassCode */
  code: ErrorClassCode;
  /** Human-readable message */
  message: string;
  /** Optional additional data */
  data?: object;
}

/**
 * Recovery action types
 */
export type RecoveryAction =
  | 'retry'      // Immediate re-attempt
  | 'backoff'    // Delayed retry with exponential backoff
  | 'replan'     // Generate new DAG version
  | 'escalate'   // Require human decision
  | 'abort';     // Fail fast

/**
 * Recovery context provided to recovery engine
 */
export interface RecoveryContext {
  /** Node ID being recovered */
  nodeId: string;
  /** Current attempt count (0-indexed) */
  attempts: number;
  /** Maximum retry attempts allowed */
  maxRetries: number;
  /** Base backoff delay in milliseconds */
  backoffBase: number;
  /** DAG reference for replan operations */
  dag?: unknown; // Placeholder for DAG type
}

/**
 * Recovery result returned after execution
 */
export interface RecoveryResult {
  /** Success indicator */
  ok: boolean;
  /** Action that was executed */
  action: RecoveryAction;
  /** Next FSM state (for orchestrator) */
  nextState?: string;
  /** Delay applied (for backoff) */
  delayMs?: number;
  /** Error if recovery failed */
  error?: string;
}

/**
 * Attempt record for tracking
 */
export interface AttemptRecord {
  /** Node ID */
  nodeId: string;
  /** Attempt number (1-indexed) */
  attempt: number;
  /** Timestamp */
  timestamp: Date;
  /** Error class */
  errorClass: ErrorClass;
  /** Action taken */
  action: RecoveryAction;
  /** Result of action */
  result: 'success' | 'failure' | 'pending';
}

/**
 * Tool result structure (from execution layer)
 */
export interface ToolResult {
  ok: boolean;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
}
