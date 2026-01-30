import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import { runMigrations } from './database';
import { saveRun, loadRun, saveNode, loadNodes, saveTransition, getTransitions } from './store';

describe('store', () => {
  let db: Database.Database;

  beforeEach(() => {
    db = new Database(':memory:');
    runMigrations(db);
  });

  afterEach(() => {
    db.close();
  });

  describe('saveRun and loadRun', () => {
    it('should save and load run', () => {
      const run = {
        run_id: 'run-1',
        started_at: new Date().toISOString(),
        ended_at: null,
        status: 'running',
        dag_version: 'dag-v1'
      };

      saveRun(db, run);
      const loaded = loadRun(db, 'run-1');

      expect(loaded).toEqual(run);
    });

    it('should return null for non-existent run', () => {
      const loaded = loadRun(db, 'non-existent');
      expect(loaded).toBeNull();
    });

    it('should update existing run', () => {
      const run = {
        run_id: 'run-1',
        started_at: new Date().toISOString(),
        ended_at: null,
        status: 'running',
        dag_version: 'dag-v1'
      };

      saveRun(db, run);

      const updated = {
        ...run,
        ended_at: new Date().toISOString(),
        status: 'completed'
      };

      saveRun(db, updated);
      const loaded = loadRun(db, 'run-1');

      expect(loaded?.status).toBe('completed');
      expect(loaded?.ended_at).toBe(updated.ended_at);
    });
  });

  describe('saveNode and loadNodes', () => {
    it('should save and load nodes', () => {
      const node = {
        node_id: 'node-1',
        dag_version: 'dag-v1',
        state: 'pending',
        type: 'task',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      saveNode(db, node);
      const nodes = loadNodes(db, 'dag-v1');

      expect(nodes).toHaveLength(1);
      expect(nodes[0]).toEqual(node);
    });

    it('should return empty array for non-existent dag version', () => {
      const nodes = loadNodes(db, 'non-existent');
      expect(nodes).toEqual([]);
    });

    it('should load multiple nodes for same dag version', () => {
      const node1 = {
        node_id: 'node-1',
        dag_version: 'dag-v1',
        state: 'pending',
        type: 'task',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const node2 = {
        node_id: 'node-2',
        dag_version: 'dag-v1',
        state: 'running',
        type: 'task',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      saveNode(db, node1);
      saveNode(db, node2);

      const nodes = loadNodes(db, 'dag-v1');
      expect(nodes).toHaveLength(2);
    });
  });

  describe('saveTransition and getTransitions', () => {
    it('should save and get transitions', () => {
      const transition = {
        id: 'trans-1',
        node_id: 'node-1',
        from_state: 'pending',
        to_state: 'running',
        ts: new Date().toISOString(),
        trigger: 'start'
      };

      saveTransition(db, transition);
      const transitions = getTransitions(db, 'node-1');

      expect(transitions).toHaveLength(1);
      expect(transitions[0]).toEqual(transition);
    });

    it('should return empty array for node with no transitions', () => {
      const transitions = getTransitions(db, 'non-existent');
      expect(transitions).toEqual([]);
    });

    it('should get multiple transitions for same node', () => {
      const trans1 = {
        id: 'trans-1',
        node_id: 'node-1',
        from_state: 'pending',
        to_state: 'running',
        ts: new Date().toISOString(),
        trigger: 'start'
      };

      const trans2 = {
        id: 'trans-2',
        node_id: 'node-1',
        from_state: 'running',
        to_state: 'completed',
        ts: new Date().toISOString(),
        trigger: 'finish'
      };

      saveTransition(db, trans1);
      saveTransition(db, trans2);

      const transitions = getTransitions(db, 'node-1');
      expect(transitions).toHaveLength(2);
    });
  });
});
