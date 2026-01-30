import type { DAG } from '../contracts/dag.schema.js';
import type { ToolResult } from '../contracts/tool.schema.js';
import { ToolResultSchema } from '../contracts/tool.schema.js';
import type { RuleResult, Violation } from './types.js';

export function enforceSerialPatchNodes(dag: DAG): RuleResult {
  const activePatchNodes = dag.nodes.filter(
    node => node.type === 'patch' && 
           (node.state === 'RUNNING' || node.state === 'CLAIMED')
  );
  
  if (activePatchNodes.length > 1) {
    const nodeIds = activePatchNodes.map(n => n.nodeId).join(', ');
    
    return {
      passed: false,
      violations: [{
        code: 'PARALLEL_PATCH_EXECUTION',
        message: `Multiple patch nodes in RUNNING/CLAIMED state: ${nodeIds}. Only one patch node may execute at a time.`,
        severity: 'error',
        metadata: { nodeIds: activePatchNodes.map(n => n.nodeId) }
      }]
    };
  }
  
  return {
    passed: true,
    violations: []
  };
}

export function enforceDagImmutability(
  dag: DAG,
  originalVersion: string
): RuleResult {
  if (dag.version !== originalVersion) {
    return {
      passed: false,
      violations: [{
        code: 'DAG_VERSION_MISMATCH',
        message: `DAG version changed during execution. Expected: ${originalVersion}, Got: ${dag.version}`,
        severity: 'error',
        metadata: { 
          expected: originalVersion,
          actual: dag.version
        }
      }]
    };
  }
  
  return {
    passed: true,
    violations: []
  };
}

export function enforceToolContract(toolResult: ToolResult): RuleResult {
  const validation = ToolResultSchema.safeParse(toolResult);
  
  if (!validation.success) {
    const violations: Violation[] = validation.error.issues.map(issue => ({
      code: 'TOOL_CONTRACT_VIOLATION',
      message: `Tool result validation failed: ${issue.message} at ${issue.path.join('.')}`,
      severity: 'error',
      metadata: {
        path: issue.path,
        zodCode: issue.code
      }
    }));
    
    return {
      passed: false,
      violations
    };
  }
  
  return {
    passed: true,
    violations: []
  };
}
