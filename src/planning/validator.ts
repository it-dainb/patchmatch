import type { DAG } from '../contracts/dag.schema.js';
import { validateDAG as baseValidateDAG } from '../orchestrator/dag.js';
import type { ValidationResult } from '../orchestrator/dag.js';

export function validateDAG(dag: DAG): ValidationResult {
  return baseValidateDAG(dag);
}
