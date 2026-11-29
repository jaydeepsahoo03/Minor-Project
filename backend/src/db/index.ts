import fs from 'fs';
import path from 'path';
import { config } from '../config';

// Dynamically require node:sqlite (native in Node.js 22.5+)
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { DatabaseSync } = require('node:sqlite');

const dbDir = path.dirname(config.dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// Instantiate native SQLite synchronous database
const rawDb = new DatabaseSync(config.dbPath);

// Enable WAL mode, busy timeout, and foreign keys for high reliability & speed
rawDb.exec('PRAGMA busy_timeout = 5000;');
rawDb.exec('PRAGMA foreign_keys = ON;');
rawDb.exec('PRAGMA journal_mode = WAL;');
rawDb.exec('PRAGMA synchronous = NORMAL;');

export interface RunResult {
  changes: number;
  lastInsertRowid: number | bigint;
}

export interface StatementWrapper {
  all(...params: any[]): any[];
  get(...params: any[]): any;
  run(...params: any[]): RunResult;
}

export interface DatabaseWrapper {
  prepare(sql: string): StatementWrapper;
  exec(sql: string): void;
  pragma(sql: string): void;
  transaction<T>(fn: () => T): () => T;
}

export const db: DatabaseWrapper = {
  prepare(sql: string): StatementWrapper {
    const stmt = rawDb.prepare(sql);
    return {
      all(...params: any[]): any[] {
        // Flatten params in case an array was passed
        const flat = params.length === 1 && Array.isArray(params[0]) ? params[0] : params;
        return stmt.all(...flat);
      },
      get(...params: any[]): any {
        const flat = params.length === 1 && Array.isArray(params[0]) ? params[0] : params;
        return stmt.get(...flat);
      },
      run(...params: any[]): RunResult {
        const flat = params.length === 1 && Array.isArray(params[0]) ? params[0] : params;
        const res = stmt.run(...flat);
        return {
          changes: Number(res.changes),
          lastInsertRowid: Number(res.lastInsertRowid)
        };
      }
    };
  },
  exec(sql: string): void {
    rawDb.exec(sql);
  },
  pragma(sql: string): void {
    rawDb.exec(`PRAGMA ${sql};`);
  },
  transaction<T>(fn: () => T): () => T {
    return (...args: any[]) => {
      rawDb.exec('BEGIN IMMEDIATE');
      try {
        const result = fn(...(args as []));
        rawDb.exec('COMMIT');
        return result;
      } catch (err) {
        rawDb.exec('ROLLBACK');
        throw err;
      }
    };
  }
};

export default db;
