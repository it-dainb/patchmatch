import type { Intent } from '../contracts/intent.schema.js';
import type { DAG, Edge } from '../contracts/dag.schema.js';
import type { Node } from '../contracts/node.schema.js';
import { createDAGVersion } from '../orchestrator/dag.js';

const CANONICAL_ORDER = [
  'orchestrator',
  'context',
  'planning',
  'execution',
  'tool_integration',
  'verification',
  'recovery',
  'observability',
  'persistence',
  'cli_tui'
] as const;

const PATCH_SUBSYSTEMS = new Set([
  'orchestrator',
  'planning',
  'execution',
  'tool_integration',
  'persistence',
  'cli_tui'
]);

type Subsystem = typeof CANONICAL_ORDER[number];

const CANONICAL_SET = new Set<string>(CANONICAL_ORDER);

export function buildDAG(intent: Intent): DAG {
  const uniqueSubsystems = Array.from(new Set(intent.subsystems));

  for (const subsystem of uniqueSubsystems) {
    if (!CANONICAL_SET.has(subsystem)) {
      throw new Error(`UNKNOWN_SUBSYSTEM: ${subsystem}`);
    }
  }

  const sortedSubsystems = uniqueSubsystems.sort((a, b) => {
    const indexA = CANONICAL_ORDER.indexOf(a as Subsystem);
    const indexB = CANONICAL_ORDER.indexOf(b as Subsystem);
    return indexA - indexB;
  });

  const nodes: Node[] = sortedSubsystems.map((subsystem, index) => {
    const deps: string[] = index > 0 ? [sortedSubsystems[index - 1]] : [];
    
    const type = PATCH_SUBSYSTEMS.has(subsystem) ? 'patch' : 'analysis';

    return {
      nodeId: subsystem,
      type,
      state: 'BLOCKED',
      deps,
      payload: {
        requestId: intent.requestId,
        goal: intent.goal,
        constraints: intent.constraints,
        acceptance: intent.acceptance
      }
    };
  });

  const edges: Edge[] = [];
  for (let i = 0; i < sortedSubsystems.length - 1; i++) {
    edges.push({
      from: sortedSubsystems[i],
      to: sortedSubsystems[i + 1]
    });
  }

  return createDAGVersion(null, nodes, edges);
}
