import crypto from 'crypto';
import type { DAG, Edge } from '../contracts/dag.schema.js';
import type { Node } from '../contracts/node.schema.js';

export type ValidationError = {
  code: string;
  message: string;
  nodeId?: string;
};

export type ValidationResult = {
  valid: boolean;
  errors: ValidationError[];
};

export function topologicalSort(dag: DAG): Node[] {
  if (dag.nodes.length === 0) {
    return [];
  }

  const inDegree = new Map<string, number>();
  const dependents = new Map<string, string[]>();
  const nodeMap = new Map<string, Node>();

  for (const node of dag.nodes) {
    nodeMap.set(node.nodeId, node);
    inDegree.set(node.nodeId, node.deps.length);
    dependents.set(node.nodeId, []);
  }

  for (const edge of dag.edges) {
    const deps = dependents.get(edge.from);
    if (deps) {
      deps.push(edge.to);
    }
  }

  const queue: string[] = [];
  for (const [nodeId, degree] of inDegree.entries()) {
    if (degree === 0) {
      queue.push(nodeId);
    }
  }
  queue.sort();

  const result: Node[] = [];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const node = nodeMap.get(current);
    if (node) {
      result.push(node);
    }

    const newlyReady: string[] = [];
    const deps = dependents.get(current) || [];
    for (const depId of deps) {
      const newDegree = inDegree.get(depId)! - 1;
      inDegree.set(depId, newDegree);
      if (newDegree === 0) {
        newlyReady.push(depId);
      }
    }

    newlyReady.sort();
    queue.push(...newlyReady);
  }

  return result;
}

export function validateDAG(dag: DAG): ValidationResult {
  const errors: ValidationError[] = [];
  const nodeIds = new Set(dag.nodes.map(n => n.nodeId));

  for (const node of dag.nodes) {
    for (const depId of node.deps) {
      if (!nodeIds.has(depId)) {
        errors.push({
          code: 'MISSING_DEP',
          message: `Node '${node.nodeId}' depends on missing node '${depId}'`,
          nodeId: node.nodeId
        });
      }
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  const sorted = topologicalSort(dag);
  if (sorted.length < dag.nodes.length) {
    errors.push({
      code: 'CYCLE_DETECTED',
      message: `DAG contains a cycle. Expected ${dag.nodes.length} nodes in topological sort, but got ${sorted.length}`
    });
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

export function createDAGVersion(
  parentVersion: string | null,
  nodes: Node[],
  edges: Edge[]
): DAG {
  const timestamp = Date.now();
  const contentHash = computeHash(nodes, edges);
  
  const parentPart = parentVersion || 'root';
  const version = `dag-${parentPart}-${timestamp}-${contentHash}`;

  return {
    version,
    nodes,
    edges
  };
}

function computeHash(nodes: Node[], edges: Edge[]): string {
  const content = JSON.stringify({ nodes, edges });
  return crypto.createHash('sha256').update(content).digest('hex').substring(0, 8);
}

export function getReadyNodes(dag: DAG): Node[] {
  const completedNodes = new Set(
    dag.nodes.filter(n => n.state === 'COMPLETED').map(n => n.nodeId)
  );

  const ready = dag.nodes.filter(node => {
    if (node.state !== 'BLOCKED') {
      return false;
    }

    return node.deps.every(depId => completedNodes.has(depId));
  });

  return ready.sort((a, b) => a.nodeId.localeCompare(b.nodeId));
}
