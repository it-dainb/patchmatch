/**
 * Failure Injection Harness
 * 
 * Provides deterministic failure injection for testing all 8 failure classes.
 * Each injection method creates errors that will be classified correctly by the recovery engine.
 */

import type { ToolResult } from '../recovery/types.js';
import Database from 'better-sqlite3';

/**
 * F1: Network Timeout - Inject network-related failures
 */
export function injectNetworkTimeout(delayMs: number): Error {
  return new Error(`ETIMEDOUT: Connection timeout after ${delayMs}ms`);
}

/**
 * F1 variant: Rate limiting
 */
export function injectRateLimit(): Error {
  return new Error('HTTP 429: Too Many Requests');
}

/**
 * F1 variant: DNS failure
 */
export function injectDNSFailure(): Error {
  return new Error('ENOTFOUND: DNS lookup failed');
}

/**
 * F2: Resource Contention - Inject SQLite BUSY
 */
export function injectResourceContention(): Error {
  return new Error('SQLITE_BUSY: database is locked');
}

/**
 * F2 helper: Create locked database
 */
export function createLockedDatabase(dbPath: string): Database.Database {
  const db = new Database(dbPath);
  // Start a transaction without ending it to lock the database
  db.prepare('BEGIN EXCLUSIVE TRANSACTION').run();
  return db;
}

/**
 * F3: Schema Validation - Inject invalid tool output
 */
export function injectSchemaValidation(missingField: string): ToolResult {
  return {
    ok: false,
    error: {
      code: 'VALIDATION_FAILED',
      message: `ZodError: Invalid input - missing required field "${missingField}"`,
      details: { missingField }
    }
  };
}

/**
 * F3 variant: Parse error
 */
export function injectParseError(): Error {
  return new Error('parse error: malformed JSON response');
}

/**
 * F4: Unsupported Environment - Force missing binary
 */
export function injectUnsupportedEnv(reason: string): Error {
  return new Error(`unsupported platform: ${reason}`);
}

/**
 * F4 variant: Missing binary (ENOENT)
 */
export function injectMissingBinary(binaryPath: string): Error {
  return new Error(`ENOENT: binary not found: ${binaryPath}`);
}

/**
 * F5: State Sync Divergence - Simulate conflicting state
 */
export function injectStateSyncDivergence(): Error {
  return new Error('conflict: parallel edit detected - state divergence');
}

/**
 * F5 variant: Missing base state
 */
export function injectMissingBaseState(): Error {
  return new Error('divergence: missing base state for merge');
}

/**
 * F6: Runaway Loop - Simulate repetitive tool calls
 */
export function injectRunawayLoop(iterations: number): Error {
  return new Error(`loop detected: same tool called ${iterations} times consecutively`);
}

/**
 * F6 variant: Timeout exceeded
 */
export function injectTimeoutExceeded(): Error {
  return new Error('repetition: timeout exceeded due to repeated failures');
}

/**
 * F7: Permission Blocked - Deny permission gate
 */
export function injectPermissionBlocked(path: string): Error {
  return new Error(`permission denied: cannot access ${path}`);
}

/**
 * F7 variant: EACCES
 */
export function injectEACCES(operation: string): Error {
  return new Error(`EACCES: ${operation} access blocked`);
}

/**
 * F8: Missing Info - Remove required file
 */
export function injectMissingInfo(path: string): Error {
  return new Error(`ENOENT: required file missing: ${path}`);
}

/**
 * F8 variant: Ambiguous instruction
 */
export function injectAmbiguousInstruction(): Error {
  return new Error('ambiguous: unclear requirement - need more specifics');
}

/**
 * Tool call simulator for testing
 */
export interface MockToolCall {
  toolName: string;
  parameters: Record<string, any>;
  shouldFail?: boolean;
  failureType?: 'network' | 'validation' | 'permission' | 'missing';
}

/**
 * Simulate a tool call with optional failure injection
 */
export async function simulateToolCall(call: MockToolCall): Promise<ToolResult> {
  if (!call.shouldFail) {
    return {
      ok: true
    };
  }

  switch (call.failureType) {
    case 'network':
      throw injectNetworkTimeout(5000);
    case 'validation':
      return injectSchemaValidation('requiredField');
    case 'permission':
      throw injectPermissionBlocked('/protected/path');
    case 'missing':
      throw injectMissingInfo('/config/required.json');
    default:
      throw new Error('Unknown failure type');
  }
}

/**
 * Loop detector for testing F6
 */
export class LoopDetector {
  private callHistory: Map<string, number> = new Map();
  private readonly threshold: number;

  constructor(threshold: number = 3) {
    this.threshold = threshold;
  }

  recordCall(toolName: string, params: string): void {
    const key = `${toolName}:${params}`;
    const count = (this.callHistory.get(key) || 0) + 1;
    this.callHistory.set(key, count);

    if (count > this.threshold) {
      throw injectRunawayLoop(count);
    }
  }

  reset(): void {
    this.callHistory.clear();
  }

  getCallCount(toolName: string, params: string): number {
    const key = `${toolName}:${params}`;
    return this.callHistory.get(key) || 0;
  }
}

/**
 * State synchronization tracker for testing F5
 */
export class StateSyncTracker {
  private states: Map<string, string> = new Map();

  setState(nodeId: string, state: string): void {
    this.states.set(nodeId, state);
  }

  getState(nodeId: string): string | undefined {
    return this.states.get(nodeId);
  }

  detectConflict(_nodeId: string, expectedState: string, actualState: string): void {
    if (expectedState !== actualState) {
      throw injectStateSyncDivergence();
    }
  }

  clear(): void {
    this.states.clear();
  }
}
