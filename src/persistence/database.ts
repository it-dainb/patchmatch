import Database from 'better-sqlite3';

export function initDatabase(dbPath: string): Database.Database {
  return new Database(dbPath);
}

export function runMigrations(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS runs(
      run_id TEXT PRIMARY KEY,
      started_at TEXT NOT NULL,
      ended_at TEXT,
      status TEXT NOT NULL,
      dag_version TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS dag_versions(
      dag_version TEXT PRIMARY KEY,
      parent_version TEXT,
      created_at TEXT NOT NULL,
      spec_hash TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS nodes(
      node_id TEXT PRIMARY KEY,
      dag_version TEXT NOT NULL,
      state TEXT NOT NULL,
      type TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_nodes_state ON nodes(state);

    CREATE TABLE IF NOT EXISTS transitions(
      id TEXT PRIMARY KEY,
      node_id TEXT NOT NULL,
      from_state TEXT,
      to_state TEXT,
      ts TEXT NOT NULL,
      trigger TEXT
    );

    CREATE TABLE IF NOT EXISTS recovery_attempts(
      id TEXT PRIMARY KEY,
      node_id TEXT NOT NULL,
      error_class TEXT NOT NULL,
      action TEXT NOT NULL,
      attempt INTEGER NOT NULL,
      ts TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tool_calls(
      id TEXT PRIMARY KEY,
      node_id TEXT NOT NULL,
      tool_id TEXT NOT NULL,
      input_hash TEXT,
      output_hash TEXT,
      ts TEXT NOT NULL,
      status TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS agent_calls(
      id TEXT PRIMARY KEY,
      node_id TEXT NOT NULL,
      agent_id TEXT NOT NULL,
      contract_hash TEXT,
      output_hash TEXT,
      ts TEXT NOT NULL,
      status TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS contexts(
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      source TEXT NOT NULL,
      priority INTEGER NOT NULL,
      ts TEXT NOT NULL,
      payload_hash TEXT
    );
  `);
}
