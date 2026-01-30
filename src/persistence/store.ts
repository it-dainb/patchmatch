import Database from 'better-sqlite3';

export interface Run {
  run_id: string;
  started_at: string;
  ended_at: string | null;
  status: string;
  dag_version: string;
}

export interface Node {
  node_id: string;
  dag_version: string;
  state: string;
  type: string;
  created_at: string;
  updated_at: string;
}

export interface Transition {
  id: string;
  node_id: string;
  from_state: string | null;
  to_state: string | null;
  ts: string;
  trigger: string | null;
}

export function saveRun(db: Database.Database, run: Run): void {
  const stmt = db.prepare(`
    INSERT INTO runs (run_id, started_at, ended_at, status, dag_version)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(run_id) DO UPDATE SET
      ended_at = excluded.ended_at,
      status = excluded.status
  `);
  
  stmt.run(run.run_id, run.started_at, run.ended_at, run.status, run.dag_version);
}

export function loadRun(db: Database.Database, runId: string): Run | null {
  const stmt = db.prepare('SELECT * FROM runs WHERE run_id = ?');
  const row = stmt.get(runId);
  return row ? (row as Run) : null;
}

export function saveNode(db: Database.Database, node: Node): void {
  const stmt = db.prepare(`
    INSERT INTO nodes (node_id, dag_version, state, type, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(node_id) DO UPDATE SET
      state = excluded.state,
      updated_at = excluded.updated_at
  `);
  
  stmt.run(node.node_id, node.dag_version, node.state, node.type, node.created_at, node.updated_at);
}

export function loadNodes(db: Database.Database, dagVersion: string): Node[] {
  const stmt = db.prepare('SELECT * FROM nodes WHERE dag_version = ?');
  return stmt.all(dagVersion) as Node[];
}

export function saveTransition(db: Database.Database, transition: Transition): void {
  const stmt = db.prepare(`
    INSERT INTO transitions (id, node_id, from_state, to_state, ts, trigger)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  
  stmt.run(transition.id, transition.node_id, transition.from_state, transition.to_state, transition.ts, transition.trigger);
}

export function getTransitions(db: Database.Database, nodeId: string): Transition[] {
  const stmt = db.prepare('SELECT * FROM transitions WHERE node_id = ? ORDER BY ts');
  return stmt.all(nodeId) as Transition[];
}
