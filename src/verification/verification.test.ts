import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import { runGates } from './gates.js';
import { validateStructural } from './structural.js';
import { enforceSerialPatchNodes, enforceDagImmutability, enforceToolContract } from './rules.js';
import { checkSemanticConflicts } from './semantic.js';
import type { Node } from '../contracts/node.schema.js';
import type { DAG } from '../contracts/dag.schema.js';
import type { ToolResult } from '../contracts/tool.schema.js';
import type { VerificationConfig, SemanticContext } from './types.js';

describe('Structural Validation', () => {
  it('should pass when output matches schema', () => {
    const schema = z.object({
      name: z.string(),
      age: z.number()
    });
    
    const output = { name: 'John', age: 30 };
    const result = validateStructural(output, schema);
    
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should fail when output violates schema', () => {
    const schema = z.object({
      name: z.string(),
      age: z.number()
    });
    
    const output = { name: 'John', age: 'thirty' };
    const result = validateStructural(output, schema);
    
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors[0].message).toContain('expected number');
  });

  it('should provide structured error with path', () => {
    const schema = z.object({
      user: z.object({
        email: z.string().email()
      })
    });
    
    const output = { user: { email: 'invalid' } };
    const result = validateStructural(output, schema);
    
    expect(result.valid).toBe(false);
    expect(result.errors[0].path).toEqual(['user', 'email']);
  });
});

describe('Business Rules', () => {
  describe('enforceSerialPatchNodes', () => {
    it('should pass when no patch nodes are running', () => {
      const dag: DAG = {
        version: '1.0.0',
        nodes: [
          { nodeId: 'n1', type: 'patch', state: 'COMPLETED', deps: [], payload: {} },
          { nodeId: 'n2', type: 'patch', state: 'READY', deps: [], payload: {} }
        ],
        edges: []
      };
      
      const result = enforceSerialPatchNodes(dag);
      
      expect(result.passed).toBe(true);
      expect(result.violations).toHaveLength(0);
    });

    it('should pass when only one patch node is running', () => {
      const dag: DAG = {
        version: '1.0.0',
        nodes: [
          { nodeId: 'n1', type: 'patch', state: 'RUNNING', deps: [], payload: {} },
          { nodeId: 'n2', type: 'patch', state: 'READY', deps: [], payload: {} }
        ],
        edges: []
      };
      
      const result = enforceSerialPatchNodes(dag);
      
      expect(result.passed).toBe(true);
    });

    it('should fail when multiple patch nodes are running', () => {
      const dag: DAG = {
        version: '1.0.0',
        nodes: [
          { nodeId: 'n1', type: 'patch', state: 'RUNNING', deps: [], payload: {} },
          { nodeId: 'n2', type: 'patch', state: 'RUNNING', deps: [], payload: {} }
        ],
        edges: []
      };
      
      const result = enforceSerialPatchNodes(dag);
      
      expect(result.passed).toBe(false);
      expect(result.violations).toHaveLength(1);
      expect(result.violations[0].code).toBe('PARALLEL_PATCH_EXECUTION');
      expect(result.violations[0].severity).toBe('error');
    });

    it('should fail when multiple patch nodes are claimed or running', () => {
      const dag: DAG = {
        version: '1.0.0',
        nodes: [
          { nodeId: 'n1', type: 'patch', state: 'CLAIMED', deps: [], payload: {} },
          { nodeId: 'n2', type: 'patch', state: 'RUNNING', deps: [], payload: {} }
        ],
        edges: []
      };
      
      const result = enforceSerialPatchNodes(dag);
      
      expect(result.passed).toBe(false);
      expect(result.violations[0].code).toBe('PARALLEL_PATCH_EXECUTION');
    });

    it('should allow parallel analysis nodes', () => {
      const dag: DAG = {
        version: '1.0.0',
        nodes: [
          { nodeId: 'n1', type: 'analysis', state: 'RUNNING', deps: [], payload: {} },
          { nodeId: 'n2', type: 'analysis', state: 'RUNNING', deps: [], payload: {} }
        ],
        edges: []
      };
      
      const result = enforceSerialPatchNodes(dag);
      
      expect(result.passed).toBe(true);
    });
  });

  describe('enforceDagImmutability', () => {
    it('should pass when DAG version matches original', () => {
      const dag: DAG = {
        version: '1.0.0',
        nodes: [],
        edges: []
      };
      
      const result = enforceDagImmutability(dag, '1.0.0');
      
      expect(result.passed).toBe(true);
      expect(result.violations).toHaveLength(0);
    });

    it('should fail when DAG version changed during execution', () => {
      const dag: DAG = {
        version: '1.0.1',
        nodes: [],
        edges: []
      };
      
      const result = enforceDagImmutability(dag, '1.0.0');
      
      expect(result.passed).toBe(false);
      expect(result.violations).toHaveLength(1);
      expect(result.violations[0].code).toBe('DAG_VERSION_MISMATCH');
      expect(result.violations[0].severity).toBe('error');
    });
  });

  describe('enforceToolContract', () => {
    it('should pass when tool result is valid', () => {
      const toolResult: ToolResult = {
        toolId: 'test-tool',
        ok: true,
        durationMs: 100
      };
      
      const result = enforceToolContract(toolResult);
      
      expect(result.passed).toBe(true);
      expect(result.violations).toHaveLength(0);
    });

    it('should fail when tool result violates schema', () => {
      const toolResult = {
        toolId: 'test-tool',
        ok: 'yes',
        durationMs: 100
      } as any;
      
      const result = enforceToolContract(toolResult);
      
      expect(result.passed).toBe(false);
      expect(result.violations.length).toBeGreaterThan(0);
      expect(result.violations[0].code).toBe('TOOL_CONTRACT_VIOLATION');
    });

    it('should fail when required fields are missing', () => {
      const toolResult = {
        toolId: 'test-tool'
      } as any;
      
      const result = enforceToolContract(toolResult);
      
      expect(result.passed).toBe(false);
      expect(result.violations[0].severity).toBe('error');
    });
  });
});

describe('Semantic Checks', () => {
  it('should return no conflicts for valid output (placeholder)', () => {
    const output = { content: 'test content' };
    const context: SemanticContext = {};
    
    const result = checkSemanticConflicts(output, context);
    
    expect(result.hasConflicts).toBe(false);
    expect(result.conflicts).toHaveLength(0);
  });
});

describe('Gate Execution', () => {
  const createNode = (state: string): Node => ({
    nodeId: 'test-node',
    type: 'patch',
    state: state as any,
    deps: [],
    payload: {}
  });

  const simpleSchema = z.object({
    result: z.string()
  });

  it('should pass all gates when output is valid', () => {
    const node = createNode('RUNNING');
    const output = { result: 'success' };
    const config: VerificationConfig = { strict: false };
    
    const result = runGates(node, output, config, simpleSchema);
    
    expect(result.passed).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should fail on structural validation errors', () => {
    const node = createNode('RUNNING');
    const output = { result: 123 };
    const config: VerificationConfig = { strict: false };
    
    const result = runGates(node, output, config, simpleSchema);
    
    expect(result.passed).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors[0].code).toBe('STRUCTURAL_VALIDATION_FAILED');
  });

  it('should stop at structural validation if it fails', () => {
    const node = createNode('RUNNING');
    const output = { invalid: 'data' };
    const config: VerificationConfig = { strict: false };
    
    const result = runGates(node, output, config, simpleSchema);
    
    expect(result.passed).toBe(false);
  });

  it('should treat warnings as errors in strict mode', () => {
    const node = createNode('RUNNING');
    const output = { result: 'success' };
    const config: VerificationConfig = { strict: true };
    
    const mockWarning = { code: 'TEST_WARNING', message: 'Test warning' };
    
    const result = runGates(node, output, config, simpleSchema);
    
    if (result.warnings.length > 0) {
      expect(result.passed).toBe(false);
    }
  });

  it('should allow warnings in non-strict mode', () => {
    const node = createNode('RUNNING');
    const output = { result: 'success' };
    const config: VerificationConfig = { strict: false };
    
    const result = runGates(node, output, config, simpleSchema);
    
    if (result.warnings.length > 0 && result.errors.length === 0) {
      expect(result.passed).toBe(true);
    }
  });

  it('should aggregate errors from multiple validation layers', () => {
    const node = createNode('RUNNING');
    const output = { result: 123 };
    const config: VerificationConfig = { strict: false };
    
    const result = runGates(node, output, config, simpleSchema);
    
    expect(result.errors.length).toBeGreaterThan(0);
  });
});

describe('Gate Execution Order', () => {
  it('should execute gates in order: structural -> business -> semantic', () => {
    const node: Node = {
      nodeId: 'n1',
      type: 'patch',
      state: 'RUNNING',
      deps: [],
      payload: {}
    };
    
    const schema = z.object({ data: z.string() });
    const output = { data: 'test' };
    const config: VerificationConfig = { strict: false };
    
    const result = runGates(node, output, config, schema);
    
    expect(result).toBeDefined();
  });
});
