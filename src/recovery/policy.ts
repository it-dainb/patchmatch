import type { ErrorClass, RecoveryAction, RecoveryContext } from './types.js';

export function getRecoveryAction(
  errorClass: ErrorClass,
  context: RecoveryContext
): RecoveryAction {
  switch (errorClass.class) {
    case 1:
      return handleNetworkTimeout(context);
    
    case 2:
      return handleResourceContention(context);
    
    case 3:
      return 'replan';
    
    case 4:
      return 'abort';
    
    case 5:
      return 'replan';
    
    case 6:
      return 'abort';
    
    case 7:
      return 'escalate';
    
    case 8:
      return 'escalate';
    
    default:
      return 'abort';
  }
}

function handleNetworkTimeout(context: RecoveryContext): RecoveryAction {
  if (context.attempts >= context.maxRetries) {
    return 'backoff';
  }
  return 'retry';
}

function handleResourceContention(context: RecoveryContext): RecoveryAction {
  const maxRetries = 5;
  
  if (context.attempts >= maxRetries) {
    return 'abort';
  }
  return 'backoff';
}
