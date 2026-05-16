import * as SQLite from 'expo-sqlite';

const database = SQLite.openDatabaseSync('splitmate.db');

export function getDatabase() {
  return database;
}

export function initializeDatabase() {
  database.execSync(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS groups (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS members (
      id TEXT PRIMARY KEY NOT NULL,
      group_id TEXT NOT NULL,
      name TEXT NOT NULL,
      avatar TEXT NOT NULL,
      sort_order INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS bills (
      id TEXT PRIMARY KEY NOT NULL,
      group_id TEXT NOT NULL,
      name TEXT NOT NULL,
      total_cents INTEGER NOT NULL,
      bill_date INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS bill_payments (
      id TEXT PRIMARY KEY NOT NULL,
      bill_id TEXT NOT NULL,
      member_id TEXT NOT NULL,
      amount_cents INTEGER NOT NULL,
      included INTEGER NOT NULL DEFAULT 1,
      is_manual INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (bill_id) REFERENCES bills(id) ON DELETE CASCADE,
      FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS bill_shares (
      id TEXT PRIMARY KEY NOT NULL,
      bill_id TEXT NOT NULL,
      member_id TEXT NOT NULL,
      amount_cents INTEGER NOT NULL,
      included INTEGER NOT NULL DEFAULT 1,
      is_manual INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (bill_id) REFERENCES bills(id) ON DELETE CASCADE,
      FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE
    );
  `);

  const billColumns = database.getAllSync<{ name: string }>(`PRAGMA table_info(bills)`);
  const hasBillDate = billColumns.some((column) => column.name === 'bill_date');

  if (!hasBillDate) {
    database.execSync(`
      ALTER TABLE bills ADD COLUMN bill_date INTEGER;
      UPDATE bills SET bill_date = created_at WHERE bill_date IS NULL;
    `);
  }
}
