import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import { initDatabase, runMigrations } from './database';

describe('database', () => {
  let db: Database.Database;

  beforeEach(() => {
    db = new Database(':memory:');
  });

  afterEach(() => {
    db.close();
  });

  describe('initDatabase', () => {
    it('should create database with in-memory path', () => {
      const testDb = initDatabase(':memory:');
      expect(testDb).toBeDefined();
      testDb.close();
    });
  });

  describe('runMigrations', () => {
    it('should create all required tables', () => {
      runMigrations(db);

      const tables = db.prepare(`
        SELECT name FROM sqlite_master 
        WHERE type='table' 
        ORDER BY name
      `).all() as Array<{ name: string }>;

      const tableNames = tables.map(t => t.name);
      
      expect(tableNames).toContain('runs');
      expect(tableNames).toContain('dag_versions');
      expect(tableNames).toContain('nodes');
      expect(tableNames).toContain('transitions');
      expect(tableNames).toContain('recovery_attempts');
      expect(tableNames).toContain('tool_calls');
      expect(tableNames).toContain('agent_calls');
      expect(tableNames).toContain('contexts');
    });

    it('should create index on nodes state', () => {
      runMigrations(db);

      const indexes = db.prepare(`
        SELECT name FROM sqlite_master 
        WHERE type='index' AND name='idx_nodes_state'
      `).all();

      expect(indexes).toHaveLength(1);
    });

    it('should be idempotent', () => {
      runMigrations(db);
      expect(() => runMigrations(db)).not.toThrow();
    });
  });
});
