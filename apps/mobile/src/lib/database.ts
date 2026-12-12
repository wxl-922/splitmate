import * as SQLite from 'expo-sqlite';

const database = SQLite.openDatabaseSync('splitmate.db');

export function getDatabase() {
  return database;
}

export function getAppSetting(key: string) {
  return database.getFirstSync<{ value: string }>(
    `SELECT value FROM app_settings WHERE key = ?`,
    [key]
  )?.value;
}

export function setAppSetting(key: string, value: string) {
  database.runSync(
    `
      INSERT INTO app_settings (key, value)
      VALUES (?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value
    `,
    [key, value]
  );
}

// Repairs databases opened by the short-lived build that removed group_id.
// Existing bill participants let us deterministically recover each bill's group.
function restoreGroupRelationshipsIfNeeded() {
  const memberColumns = database.getAllSync<{ name: string }>(`PRAGMA table_info(members)`);
  const billColumns = database.getAllSync<{ name: string }>(`PRAGMA table_info(bills)`);
  const hasMemberGroupId = memberColumns.some((column) => column.name === 'group_id');
  const hasBillGroupId = billColumns.some((column) => column.name === 'group_id');

  if (
    memberColumns.length === 0 ||
    billColumns.length === 0 ||
    hasMemberGroupId ||
    hasBillGroupId
  ) {
    return;
  }

  const recoveredGroupId = 'group_recovered_decoupling';
  const recoveredAt = Date.now();

  database.execSync(`
    PRAGMA foreign_keys = OFF;
    BEGIN TRANSACTION;

    CREATE TABLE IF NOT EXISTS group_members (
      group_id TEXT NOT NULL,
      member_id TEXT NOT NULL,
      sort_order INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (group_id, member_id)
    );

    INSERT OR IGNORE INTO groups (id, name, created_at, updated_at)
    SELECT '${recoveredGroupId}', 'Recovered bills', ${recoveredAt}, ${recoveredAt}
    WHERE
      EXISTS (
        SELECT 1
        FROM members
        WHERE NOT EXISTS (
          SELECT 1
          FROM group_members
          INNER JOIN groups ON groups.id = group_members.group_id
          WHERE group_members.member_id = members.id
        )
      )
      OR (
        EXISTS (SELECT 1 FROM bills)
        AND NOT EXISTS (SELECT 1 FROM groups)
      );

    CREATE TEMP TABLE members_restore AS
    SELECT
      members.id,
      COALESCE(
        (
          SELECT group_members.group_id
          FROM group_members
          INNER JOIN groups ON groups.id = group_members.group_id
          WHERE group_members.member_id = members.id
          ORDER BY group_members.created_at ASC, group_members.group_id ASC
          LIMIT 1
        ),
        '${recoveredGroupId}'
      ) AS group_id,
      members.name,
      members.avatar,
      COALESCE(
        (
          SELECT group_members.sort_order
          FROM group_members
          INNER JOIN groups ON groups.id = group_members.group_id
          WHERE group_members.member_id = members.id
          ORDER BY group_members.created_at ASC, group_members.group_id ASC
          LIMIT 1
        ),
        members.sort_order
      ) AS sort_order,
      members.created_at,
      members.updated_at
    FROM members;

    CREATE TEMP TABLE bills_restore AS
    SELECT
      bills.id,
      COALESCE(
        (
          SELECT members_restore.group_id
          FROM members_restore
          INNER JOIN (
            SELECT member_id
            FROM bill_payments
            WHERE bill_id = bills.id AND included = 1
            UNION ALL
            SELECT member_id
            FROM bill_shares
            WHERE bill_id = bills.id AND included = 1
          ) AS bill_members ON bill_members.member_id = members_restore.id
          GROUP BY members_restore.group_id
          ORDER BY COUNT(*) DESC, members_restore.group_id ASC
          LIMIT 1
        ),
        (SELECT id FROM groups ORDER BY created_at ASC, id ASC LIMIT 1)
      ) AS group_id,
      bills.name,
      bills.total_cents,
      bills.bill_date,
      bills.created_at,
      bills.updated_at
    FROM bills;

    CREATE TEMP TABLE bill_payments_restore AS SELECT * FROM bill_payments;
    CREATE TEMP TABLE bill_shares_restore AS SELECT * FROM bill_shares;

    DROP TABLE bill_payments;
    DROP TABLE bill_shares;
    DROP TABLE group_members;
    DROP TABLE bills;
    DROP TABLE members;

    CREATE TABLE members (
      id TEXT PRIMARY KEY NOT NULL,
      group_id TEXT NOT NULL,
      name TEXT NOT NULL,
      avatar TEXT NOT NULL,
      sort_order INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE
    );

    CREATE TABLE bills (
      id TEXT PRIMARY KEY NOT NULL,
      group_id TEXT NOT NULL,
      name TEXT NOT NULL,
      total_cents INTEGER NOT NULL,
      bill_date INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE
    );

    CREATE TABLE bill_payments (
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

    CREATE TABLE bill_shares (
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

    INSERT INTO members SELECT * FROM members_restore;
    INSERT INTO bills SELECT * FROM bills_restore;
    INSERT INTO bill_payments SELECT * FROM bill_payments_restore;
    INSERT INTO bill_shares SELECT * FROM bill_shares_restore;

    DROP TABLE members_restore;
    DROP TABLE bills_restore;
    DROP TABLE bill_payments_restore;
    DROP TABLE bill_shares_restore;

    COMMIT;
    PRAGMA foreign_keys = ON;
  `);
}

export function initializeDatabase() {
  restoreGroupRelationshipsIfNeeded();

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

    CREATE TABLE IF NOT EXISTS transfers (
      id TEXT PRIMARY KEY NOT NULL,
      group_id TEXT NOT NULL,
      from_member_id TEXT NOT NULL,
      to_member_id TEXT NOT NULL,
      amount_cents INTEGER NOT NULL,
      transferred_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE,
      FOREIGN KEY (from_member_id) REFERENCES members(id),
      FOREIGN KEY (to_member_id) REFERENCES members(id),
      CHECK (from_member_id != to_member_id),
      CHECK (amount_cents > 0)
    );

    CREATE INDEX IF NOT EXISTS transfers_group_date_idx
      ON transfers(group_id, transferred_at DESC, created_at DESC);

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS saved_groups (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS saved_group_members (
      id TEXT PRIMARY KEY NOT NULL,
      saved_group_id TEXT NOT NULL,
      name TEXT NOT NULL,
      avatar TEXT NOT NULL,
      sort_order INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (saved_group_id) REFERENCES saved_groups(id) ON DELETE CASCADE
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

  addUniqueAllocationIndexesIfNeeded();
}

// One payment row and one share row per member per bill: a second row would count the member's
// money twice in every balance. The app never writes duplicates; any left over keep the first row.
function addUniqueAllocationIndexesIfNeeded() {
  for (const table of ['bill_payments', 'bill_shares']) {
    const indexName = `${table}_bill_member_unique`;
    const existingIndex = database.getFirstSync<{ name: string }>(
      `SELECT name FROM sqlite_master WHERE type = 'index' AND name = ?`,
      [indexName]
    );

    if (existingIndex) {
      continue;
    }

    database.withTransactionSync(() => {
      database.execSync(`
        DELETE FROM ${table}
        WHERE rowid NOT IN (SELECT MIN(rowid) FROM ${table} GROUP BY bill_id, member_id);
        CREATE UNIQUE INDEX ${indexName} ON ${table} (bill_id, member_id);
      `);
    });
  }
}
