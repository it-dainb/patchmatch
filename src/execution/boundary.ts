import type { AgentContract, AuthorityScope } from '../contracts/agent.schema.js';
import type { Node } from '../contracts/node.schema.js';
import type { AgentContext, Operation, ValidationResult } from './types.js';
import { MAX_ARTIFACT_SIZE } from '../context/types.js';
import { createTimeoutController } from './timeout.js';

const MAX_TIMEOUT_MS = 300000;

const VALID_AUTHORITY_SCOPES: AuthorityScope[] = [
  'read-only',
  'write-single',
  'write-scoped',
  'write-full'
];

export function validateAgentContract(contract: AgentContract): ValidationResult {
  if (!contract.nodeId || contract.nodeId.trim() === '') {
    return {
      valid: false,
      error: {
        code: 'INVALID_NODE_ID',
        message: 'Node ID must be non-empty'
      }
    };
  }

  if (!contract.taskDescription || contract.taskDescription.trim() === '') {
    return {
      valid: false,
      error: {
        code: 'INVALID_TASK_DESCRIPTION',
        message: 'Task description must be non-empty'
      }
    };
  }

  if (contract.timeout <= 0) {
    return {
      valid: false,
      error: {
        code: 'INVALID_TIMEOUT',
        message: 'Timeout must be positive'
      }
    };
  }

  if (contract.timeout > MAX_TIMEOUT_MS) {
    return {
      valid: false,
      error: {
        code: 'TIMEOUT_EXCEEDED',
        message: `Timeout cannot exceed ${MAX_TIMEOUT_MS}ms (5 minutes)`
      }
    };
  }

  if (!VALID_AUTHORITY_SCOPES.includes(contract.authorityScope)) {
    return {
      valid: false,
      error: {
        code: 'INVALID_AUTHORITY_SCOPE',
        message: `Authority scope must be one of: ${VALID_AUTHORITY_SCOPES.join(', ')}`
      }
    };
  }

  const contextSize = JSON.stringify(contract.context).length;
  if (contextSize > MAX_ARTIFACT_SIZE) {
    return {
      valid: false,
      error: {
        code: 'CONTEXT_SIZE_EXCEEDED',
        message: `Context size (${contextSize} bytes) exceeds maximum (${MAX_ARTIFACT_SIZE} bytes)`
      }
    };
  }

  return { valid: true };
}

export function checkAuthorityScope(contract: AgentContract, operation: Operation): boolean {
  if (operation.type === 'read') {
    return true;
  }

  switch (contract.authorityScope) {
    case 'read-only':
      return false;

    case 'write-single': {
      const targetFile = (contract.context as any).targetFile;
      if (!targetFile) {
        return false;
      }
      return operation.path === targetFile;
    }

    case 'write-scoped': {
      const scopePattern = (contract.context as any).scopePattern;
      if (!scopePattern) {
        return false;
      }
      return matchesGlob(operation.path, scopePattern);
    }

    case 'write-full':
      return true;

    default:
      return false;
  }
}

function matchesGlob(path: string, pattern: string): boolean {
  const regexPattern = pattern
    .replace(/\./g, '\\.')
    .replace(/\*\*\//g, '(?:.*/)?')
    .replace(/\/\*\*/g, '(?:/.*)?')
    .replace(/\*\*/g, '.*')
    .replace(/\*/g, '[^/]*');
  
  const regex = new RegExp(`^${regexPattern}$`);
  return regex.test(path);
}

export function createAgentContext(_node: Node, contract: AgentContract): AgentContext {
  const { abortController } = createTimeoutController(contract.timeout);

  const allowedTools = determineAllowedTools(contract.authorityScope);

  return {
    nodeId: contract.nodeId,
    taskDescription: contract.taskDescription,
    boundedContext: contract.context,
    allowedTools,
    timeout: contract.timeout,
    abortSignal: abortController.signal
  };
}

function determineAllowedTools(authorityScope: AuthorityScope): string[] {
  const readTools = ['read', 'list', 'search', 'ast-analyze'];
  const writeTools = ['write', 'edit', 'delete'];

  switch (authorityScope) {
    case 'read-only':
      return readTools;
    
    case 'write-single':
    case 'write-scoped':
    case 'write-full':
      return [...readTools, ...writeTools];
    
    default:
      return readTools;
  }
}
