import type { RecoveryAction, RecoveryContext, RecoveryResult } from './types.js';

export async function executeRecovery(
  action: RecoveryAction,
  context: RecoveryContext
): Promise<RecoveryResult> {
  switch (action) {
    case 'retry':
      return executeRetry(context);
    
    case 'backoff':
      return executeBackoff(context);
    
    case 'replan':
      return executeReplan(context);
    
    case 'escalate':
      return executeEscalate(context);
    
    case 'abort':
      return executeAbort(context);
    
    default:
      return {
        ok: false,
        action,
        error: `Unknown recovery action: ${action}`
      };
  }
}

function executeRetry(_context: RecoveryContext): RecoveryResult {
  return {
    ok: true,
    action: 'retry',
    nextState: 'READY'
  };
}

async function executeBackoff(context: RecoveryContext): Promise<RecoveryResult> {
  const delayMs = calculateBackoffDelay(context.backoffBase, context.attempts);
  
  await sleep(delayMs);
  
  return {
    ok: true,
    action: 'backoff',
    nextState: 'READY',
    delayMs
  };
}

function calculateBackoffDelay(baseMs: number, attempt: number): number {
  const exponentialDelay = baseMs * Math.pow(2, attempt);
  const jitterMs = Math.random() * baseMs;
  return Math.floor(exponentialDelay + jitterMs);
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function executeReplan(_context: RecoveryContext): RecoveryResult {
  return {
    ok: true,
    action: 'replan',
    nextState: 'BLOCKED'
  };
}

function executeEscalate(_context: RecoveryContext): RecoveryResult {
  return {
    ok: true,
    action: 'escalate',
    nextState: 'PENDING_REVIEW'
  };
}

function executeAbort(context: RecoveryContext): RecoveryResult {
  return {
    ok: false,
    action: 'abort',
    nextState: 'ERROR',
    error: `Aborted at node ${context.nodeId} after ${context.attempts} attempts`
  };
}
