import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { runVersionedMigrations } from './migrations';

const DEFAULT_DB_PATH = path.join(process.cwd(), 'data', 'atelier-cv.db');

declare global {
  var __atelierDb: DatabaseSync | undefined;
  var __atelierDbPath: string | undefined;
  var __atelierTxDepth: WeakMap<DatabaseSync, number> | undefined;
}

function getTxDepthMap(): WeakMap<DatabaseSync, number> {
  if (!globalThis.__atelierTxDepth) {
    globalThis.__atelierTxDepth = new WeakMap<DatabaseSync, number>();
  }
  return globalThis.__atelierTxDepth;
}

export function resolveDbPath(): string {
  const configured = process.env.ATELIER_DB_PATH?.trim();
  if (!configured) return DEFAULT_DB_PATH;
  return path.isAbsolute(configured)
    ? configured
    : path.resolve(process.cwd(), configured);
}

export function getDb(): DatabaseSync {
  const targetPath = resolveDbPath();

  if (globalThis.__atelierDb && globalThis.__atelierDbPath === targetPath) {
    return globalThis.__atelierDb;
  }

  if (globalThis.__atelierDb) {
    try {
      globalThis.__atelierDb.close();
    } catch {
      // Ignore close errors when switching paths in tests
    }
  }

  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  const db = new DatabaseSync(targetPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA synchronous = NORMAL;');
  db.exec('PRAGMA temp_store = MEMORY;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');
  runVersionedMigrations(db);

  globalThis.__atelierDb = db;
  globalThis.__atelierDbPath = targetPath;
  return db;
}

export function getDbSchemaVersion(): number {
  const db = getDb();
  const row = db.prepare('PRAGMA user_version').get() as { user_version?: number } | undefined;
  return Number(row?.user_version ?? 0);
}

/**
 * Executes a synchronous SQLite unit of work atomically using BEGIN IMMEDIATE,
 * supporting nested calls cleanly via SQLite SAVEPOINTs.
 */
export function withTransaction<T>(fn: () => T): T {
  const db = getDb();
  const depthMap = getTxDepthMap();
  const depth = depthMap.get(db) ?? 0;

  if (depth === 0) {
    db.exec('BEGIN IMMEDIATE;');
    depthMap.set(db, 1);
    try {
      const result = fn();
      db.exec('COMMIT;');
      return result;
    } catch (err) {
      try {
        db.exec('ROLLBACK;');
      } catch {
        // Ignore rollback failure if connection is already closed
      }
      throw err;
    } finally {
      depthMap.set(db, 0);
    }
  }

  const savepoint = `atelier_sp_${depth}`;
  db.exec(`SAVEPOINT ${savepoint};`);
  depthMap.set(db, depth + 1);
  try {
    const result = fn();
    db.exec(`RELEASE SAVEPOINT ${savepoint};`);
    return result;
  } catch (err) {
    try {
      db.exec(`ROLLBACK TO SAVEPOINT ${savepoint}; RELEASE SAVEPOINT ${savepoint};`);
    } catch {
      // Ignore savepoint rollback failure
    }
    throw err;
  } finally {
    depthMap.set(db, depth);
  }
}

export function closeDb(): void {
  if (globalThis.__atelierDb) {
    globalThis.__atelierDb.close();
    globalThis.__atelierDb = undefined;
    globalThis.__atelierDbPath = undefined;
  }
}
