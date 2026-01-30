import type { ErrorClass, ToolResult } from './types.js';

export function classifyError(error: Error | ToolResult): ErrorClass {
  const message = extractMessage(error);
  const lowerMessage = message.toLowerCase();
  
  if (isNetworkTimeout(lowerMessage)) {
    return {
      class: 1,
      code: 'network_timeout',
      message
    };
  }
  
  if (isResourceContention(lowerMessage)) {
    return {
      class: 2,
      code: 'resource_contention',
      message
    };
  }
  
  if (isSchemaValidation(lowerMessage)) {
    return {
      class: 3,
      code: 'schema_validation',
      message
    };
  }
  
  if (isUnsupportedEnvironment(lowerMessage)) {
    return {
      class: 4,
      code: 'unsupported_env',
      message
    };
  }
  
  if (isStateSync(lowerMessage)) {
    return {
      class: 5,
      code: 'state_sync',
      message
    };
  }
  
  if (isRunawayLoop(lowerMessage)) {
    return {
      class: 6,
      code: 'runaway_loop',
      message
    };
  }
  
  if (isPermissionBlocked(lowerMessage)) {
    return {
      class: 7,
      code: 'permission_blocked',
      message
    };
  }
  
  if (isMissingInfo(lowerMessage)) {
    return {
      class: 8,
      code: 'missing_info',
      message
    };
  }
  
  return {
    class: 8,
    code: 'missing_info',
    message: `Unclassified error: ${message}`
  };
}

function extractMessage(error: Error | ToolResult): string {
  if ('ok' in error && !error.ok && error.error) {
    return error.error.message || error.error.code || 'Unknown error';
  }
  
  if (error instanceof Error) {
    return error.message;
  }
  
  return String(error);
}

function isNetworkTimeout(message: string): boolean {
  return (
    message.includes('etimedout') ||
    message.includes('econnrefused') ||
    message.includes('429') ||
    message.includes('too many requests') ||
    message.includes('enotfound') ||
    message.includes('dns') ||
    message.includes('connection timeout') ||
    message.includes('network timeout')
  );
}

function isResourceContention(message: string): boolean {
  return (
    message.includes('sqlite_busy') ||
    message.includes('database is locked') ||
    message.includes('db locked')
  );
}

function isSchemaValidation(message: string): boolean {
  return (
    message.includes('zoderror') ||
    message.includes('parse error') ||
    message.includes('validation failed') ||
    message.includes('invalid input')
  );
}

function isUnsupportedEnvironment(message: string): boolean {
  const hasEnoent = message.includes('enoent');
  const isBinary = message.includes('binary') || message.includes('/usr/') || message.includes('/bin/');
  
  return (
    message.includes('unsupported platform') ||
    message.includes('unsupported') ||
    (hasEnoent && isBinary)
  );
}

function isStateSync(message: string): boolean {
  return (
    message.includes('conflict') ||
    message.includes('divergence') ||
    message.includes('parallel edit')
  );
}

function isRunawayLoop(message: string): boolean {
  return (
    message.includes('loop detected') ||
    message.includes('repetition') ||
    message.includes('timeout exceeded')
  );
}

function isPermissionBlocked(message: string): boolean {
  return (
    message.includes('permission denied') ||
    message.includes('eacces') ||
    message.includes('access blocked')
  );
}

function isMissingInfo(message: string): boolean {
  const hasEnoent = message.includes('enoent');
  const isFile = message.includes('file') || message.includes('config') || message.includes('required');
  
  return (
    message.includes('ambiguous') ||
    (hasEnoent && isFile)
  );
}
