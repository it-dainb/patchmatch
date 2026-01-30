import type { DAG, Edge } from '../contracts/dag.schema.js';
import type { Node } from '../contracts/node.schema.js';
import { createDAGVersion, validateDAG } from '../orchestrator/dag.js';

export function extendDAG(dag: DAG, newNodes: Node[], newEdges: Edge[]): DAG {
  const existingNodeIds = new Set(dag.nodes.map(n => n.nodeId));
  
  const mergedNodes = [...dag.nodes];
  for (const newNode of newNodes) {
    if (!existingNodeIds.has(newNode.nodeId)) {
      mergedNodes.push(newNode);
      existingNodeIds.add(newNode.nodeId);
    }
  }

  const edgeSet = new Set(dag.edges.map(e => `${e.from}->${e.to}`));
  const mergedEdges = [...dag.edges];
  
  for (const newEdge of newEdges) {
    const edgeKey = `${newEdge.from}->${newEdge.to}`;
    if (!edgeSet.has(edgeKey)) {
      mergedEdges.push(newEdge);
      edgeSet.add(edgeKey);
    }
  }

  for (const node of mergedNodes) {
    for (const depId of node.deps) {
      const edgeKey = `${depId}->${node.nodeId}`;
      if (!edgeSet.has(edgeKey)) {
        mergedEdges.push({ from: depId, to: node.nodeId });
        edgeSet.add(edgeKey);
      }
    }
  }

  const extendedDAG = createDAGVersion(dag.version, mergedNodes, mergedEdges);

  const validationResult = validateDAG(extendedDAG);
  if (!validationResult.valid) {
    throw new Error(`Invalid DAG after extension: ${JSON.stringify(validationResult.errors)}`);
  }

  return extendedDAG;
}
