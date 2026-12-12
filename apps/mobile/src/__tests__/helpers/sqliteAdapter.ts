import { createRequire } from 'node:module';

// node:sqlite only exists with the node: prefix, which the test bundler does not resolve on its own.
type Param = string | number | bigint | null | Uint8Array;

// Just the parts of node:sqlite used here; the project has no Node type definitions.
type Statement = {
  run(...params: Param[]): { changes: number | bigint; lastInsertRowid: number | bigint };
  get(...params: Param[]): unknown;
  all(...params: Param[]): unknown[];
};
type NodeDatabase = {
  exec(source: string): void;
  prepare(source: string): Statement;
  close(): void;
};

const require = createRequire(import.meta.url);
const { DatabaseSync } = require('node:sqlite') as {
  DatabaseSync: new (location: string) => NodeDatabase;
};

function toParams(params: unknown[] = []): Param[] {
  return params.map((value) => {
    if (value === undefined) {
      return null;
    }

    if (typeof value === 'boolean') {
      return value ? 1 : 0;
    }

    return value as Param;
  });
}

/**
 * The part of expo-sqlite's synchronous API that the app uses, backed by an in-memory node:sqlite
 * database. `reset()` swaps in a fresh database so every test starts empty.
 */
export function createSqliteAdapter() {
  let database = new DatabaseSync(':memory:');

  return {
    reset() {
      database.close();
      database = new DatabaseSync(':memory:');
    },
    execSync(source: string) {
      database.exec(source);
    },
    runSync(source: string, params?: unknown[]) {
      const result = database.prepare(source).run(...toParams(params));

      return { changes: Number(result.changes), lastInsertRowId: Number(result.lastInsertRowid) };
    },
    getFirstSync<T>(source: string, params?: unknown[]) {
      return (database.prepare(source).get(...toParams(params)) ?? null) as T | null;
    },
    getAllSync<T>(source: string, params?: unknown[]) {
      return database.prepare(source).all(...toParams(params)) as T[];
    },
    withTransactionSync(task: () => void) {
      database.exec('BEGIN');

      try {
        task();
        database.exec('COMMIT');
      } catch (error) {
        database.exec('ROLLBACK');
        throw error;
      }
    },
  };
}

export type SqliteAdapter = ReturnType<typeof createSqliteAdapter>;
