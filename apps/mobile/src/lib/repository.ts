import { getDatabase } from './database';
import { formatDateParts } from './date';
import { createId } from './id';
import { centsToInput } from './money';
import { rebalanceAllocations, resetAllocationsEven } from './split';
import { buildMemberBalances, minimizeTransfers } from './settlement';
import type {
  Allocation,
  Bill,
  BillDetails,
  BillDraft,
  EditableAllocation,
  Group,
  GroupDetail,
  GroupSummary,
  Member,
} from '../types';

type GroupRow = {
  id: string;
  name: string;
  created_at: number;
  updated_at: number;
  member_count: number | null;
  bill_count: number | null;
  total_cents: number | null;
};

type MemberRow = {
  id: string;
  group_id: string;
  name: string;
  avatar: string;
  sort_order: number;
  created_at: number;
  updated_at: number;
};

type BillRow = {
  id: string;
  group_id: string;
  name: string;
  total_cents: number;
  bill_date: number | null;
  created_at: number;
  updated_at: number;
};

type AllocationRow = {
  id: string;
  bill_id: string;
  member_id: string;
  amount_cents: number;
  included: number;
  is_manual: number;
  sort_order: number;
  member_name: string;
  member_avatar: string;
};

type RawAllocationRow = {
  id: string;
  bill_id: string;
  member_id: string;
  amount_cents: number;
  included: number;
  is_manual: number;
  sort_order: number;
};

function toBoolean(value: number) {
  return value === 1;
}

function mapGroup(row: GroupRow): Group {
  return {
    id: row.id,
    name: row.name,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapGroupSummary(row: GroupRow): GroupSummary {
  return {
    ...mapGroup(row),
    memberCount: row.member_count ?? 0,
    billCount: row.bill_count ?? 0,
    totalCents: row.total_cents ?? 0,
  };
}

function mapMember(row: MemberRow): Member {
  return {
    id: row.id,
    groupId: row.group_id,
    name: row.name,
    avatar: row.avatar,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapBill(row: BillRow): Bill {
  return {
    id: row.id,
    groupId: row.group_id,
    name: row.name,
    totalCents: row.total_cents,
    billDate: row.bill_date ?? row.created_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapAllocation(row: AllocationRow): Allocation & {
  memberName: string;
  memberAvatar: string;
} {
  return {
    id: row.id,
    billId: row.bill_id,
    memberId: row.member_id,
    amountCents: row.amount_cents,
    included: toBoolean(row.included),
    isManual: toBoolean(row.is_manual),
    sortOrder: row.sort_order,
    memberName: row.member_name,
    memberAvatar: row.member_avatar,
  };
}

function buildEditableAllocations(
  members: Member[],
  existingAllocations: Array<Allocation & { memberName: string; memberAvatar: string }>
) {
  const allocationMap = new Map(existingAllocations.map((allocation) => [allocation.memberId, allocation]));

  return members.map<EditableAllocation>((member) => {
    const existingAllocation = allocationMap.get(member.id);

    return {
      memberId: member.id,
      memberName: member.name,
      memberAvatar: member.avatar,
      sortOrder: member.sortOrder,
      included: existingAllocation?.included ?? false,
      isManual: existingAllocation?.isManual ?? false,
      amountCents: existingAllocation?.amountCents ?? 0,
      amountInput: centsToInput(existingAllocation?.amountCents ?? 0),
    };
  });
}

function normalizeStoredAllocations(rows: RawAllocationRow[], totalCents: number) {
  const normalizedRows = rebalanceAllocations(
    rows.map<EditableAllocation>((row) => ({
      memberId: row.member_id,
      memberName: '',
      memberAvatar: '',
      sortOrder: row.sort_order,
      included: toBoolean(row.included),
      isManual: toBoolean(row.is_manual),
      amountCents: row.amount_cents,
      amountInput: centsToInput(row.amount_cents),
    })),
    totalCents
  );

  return normalizedRows.map((row) => ({
    memberId: row.memberId,
    amountCents: row.amountCents,
    included: row.included ? 1 : 0,
    isManual: row.isManual ? 1 : 0,
    sortOrder: row.sortOrder,
  }));
}

export function listGroups() {
  const database = getDatabase();

  return database.getAllSync<GroupRow>(
    `
      SELECT
        groups.id,
        groups.name,
        groups.created_at,
        groups.updated_at,
        COALESCE(member_counts.member_count, 0) AS member_count,
        COALESCE(bill_counts.bill_count, 0) AS bill_count,
        COALESCE(bill_totals.total_cents, 0) AS total_cents
      FROM groups
      LEFT JOIN (
        SELECT group_id, COUNT(*) AS member_count
        FROM members
        GROUP BY group_id
      ) AS member_counts ON member_counts.group_id = groups.id
      LEFT JOIN (
        SELECT group_id, COUNT(*) AS bill_count
        FROM bills
        GROUP BY group_id
      ) AS bill_counts ON bill_counts.group_id = groups.id
      LEFT JOIN (
        SELECT group_id, SUM(total_cents) AS total_cents
        FROM bills
        GROUP BY group_id
      ) AS bill_totals ON bill_totals.group_id = groups.id
      ORDER BY groups.updated_at DESC
    `
  ).map(mapGroupSummary);
}

export function createGroup(name: string) {
  const database = getDatabase();
  const now = Date.now();
  const group: Group = {
    id: createId('group'),
    name: name.trim(),
    createdAt: now,
    updatedAt: now,
  };

  database.runSync(
    `
      INSERT INTO groups (id, name, created_at, updated_at)
      VALUES (?, ?, ?, ?)
    `,
    [group.id, group.name, group.createdAt, group.updatedAt]
  );

  return group;
}

export function updateGroup(groupId: string, name: string) {
  const database = getDatabase();
  const now = Date.now();

  database.runSync(
    `
      UPDATE groups
      SET name = ?, updated_at = ?
      WHERE id = ?
    `,
    [name.trim(), now, groupId]
  );
}

export function groupNameExists(name: string, excludeGroupId?: string) {
  const database = getDatabase();
  const normalizedName = name.trim().toLocaleLowerCase();

  if (!normalizedName) {
    return false;
  }

  const existingGroup = excludeGroupId
    ? database.getFirstSync<{ id: string }>(
        `
          SELECT id
          FROM groups
          WHERE lower(trim(name)) = ?
            AND id != ?
          LIMIT 1
        `,
        [normalizedName, excludeGroupId]
      )
    : database.getFirstSync<{ id: string }>(
        `
          SELECT id
          FROM groups
          WHERE lower(trim(name)) = ?
          LIMIT 1
        `,
        [normalizedName]
      );

  return Boolean(existingGroup);
}

export function memberNameExists(groupId: string, name: string, excludeMemberId?: string) {
  const database = getDatabase();
  const normalizedName = name.trim().toLocaleLowerCase();

  if (!normalizedName) {
    return false;
  }

  const existingMember = excludeMemberId
    ? database.getFirstSync<{ id: string }>(
        `
          SELECT id
          FROM members
          WHERE group_id = ?
            AND lower(trim(name)) = ?
            AND id != ?
          LIMIT 1
        `,
        [groupId, normalizedName, excludeMemberId]
      )
    : database.getFirstSync<{ id: string }>(
        `
          SELECT id
          FROM members
          WHERE group_id = ?
            AND lower(trim(name)) = ?
          LIMIT 1
        `,
        [groupId, normalizedName]
      );

  return Boolean(existingMember);
}

export function createMember(groupId: string, name: string, avatar: string) {
  const database = getDatabase();
  const now = Date.now();
  const nextSortOrderRow = database.getFirstSync<{ next_sort_order: number }>(
    `
      SELECT COALESCE(MAX(sort_order), -1) + 1 AS next_sort_order
      FROM members
      WHERE group_id = ?
    `,
    [groupId]
  );

  const member: Member = {
    id: createId('member'),
    groupId,
    name: name.trim(),
    avatar: avatar.trim() || '🙂',
    sortOrder: nextSortOrderRow?.next_sort_order ?? 0,
    createdAt: now,
    updatedAt: now,
  };

  database.runSync(
    `
      INSERT INTO members (id, group_id, name, avatar, sort_order, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `,
    [
      member.id,
      member.groupId,
      member.name,
      member.avatar,
      member.sortOrder,
      member.createdAt,
      member.updatedAt,
    ]
  );

  database.runSync(`UPDATE groups SET updated_at = ? WHERE id = ?`, [now, groupId]);

  return member;
}

export function updateMember(memberId: string, groupId: string, name: string, avatar: string) {
  const database = getDatabase();
  const now = Date.now();

  database.runSync(
    `
      UPDATE members
      SET name = ?, avatar = ?, updated_at = ?
      WHERE id = ? AND group_id = ?
    `,
    [name.trim(), avatar.trim() || '🙂', now, memberId, groupId]
  );

  database.runSync(`UPDATE groups SET updated_at = ? WHERE id = ?`, [now, groupId]);
}

export function getGroupDetail(groupId: string) {
  const database = getDatabase();
  const groupRow = database.getFirstSync<GroupRow>(
    `
      SELECT
        groups.id,
        groups.name,
        groups.created_at,
        groups.updated_at,
        0 AS member_count,
        0 AS bill_count,
        0 AS total_cents
      FROM groups
      WHERE groups.id = ?
    `,
    [groupId]
  );

  if (!groupRow) {
    return null;
  }

  const members = database
    .getAllSync<MemberRow>(
      `
        SELECT id, group_id, name, avatar, sort_order, created_at, updated_at
        FROM members
        WHERE group_id = ?
        ORDER BY sort_order ASC, created_at ASC
      `,
      [groupId]
    )
    .map(mapMember);
  const billRows = database
    .getAllSync<BillRow>(
      `
        SELECT id, group_id, name, total_cents, bill_date, created_at, updated_at
        FROM bills
        WHERE group_id = ?
        ORDER BY bill_date DESC, created_at DESC
      `,
      [groupId]
    )
    .map(mapBill);
  const paymentRows = database
    .getAllSync<AllocationRow>(
      `
        SELECT
          bill_payments.id,
          bill_payments.bill_id,
          bill_payments.member_id,
          bill_payments.amount_cents,
          bill_payments.included,
          bill_payments.is_manual,
          bill_payments.sort_order,
          members.name AS member_name,
          members.avatar AS member_avatar
        FROM bill_payments
        INNER JOIN bills ON bills.id = bill_payments.bill_id
        INNER JOIN members ON members.id = bill_payments.member_id
        WHERE bills.group_id = ?
        ORDER BY bill_payments.sort_order ASC
      `,
      [groupId]
    )
    .map(mapAllocation);
  const shareRows = database
    .getAllSync<AllocationRow>(
      `
        SELECT
          bill_shares.id,
          bill_shares.bill_id,
          bill_shares.member_id,
          bill_shares.amount_cents,
          bill_shares.included,
          bill_shares.is_manual,
          bill_shares.sort_order,
          members.name AS member_name,
          members.avatar AS member_avatar
        FROM bill_shares
        INNER JOIN bills ON bills.id = bill_shares.bill_id
        INNER JOIN members ON members.id = bill_shares.member_id
        WHERE bills.group_id = ?
        ORDER BY bill_shares.sort_order ASC
      `,
      [groupId]
    )
    .map(mapAllocation);

  const paymentsByBillId = new Map<string, BillDetails['payments']>();
  const sharesByBillId = new Map<string, BillDetails['shares']>();

  for (const paymentRow of paymentRows) {
    const billPayments = paymentsByBillId.get(paymentRow.billId) ?? [];
    billPayments.push(paymentRow);
    paymentsByBillId.set(paymentRow.billId, billPayments);
  }

  for (const shareRow of shareRows) {
    const billShares = sharesByBillId.get(shareRow.billId) ?? [];
    billShares.push(shareRow);
    sharesByBillId.set(shareRow.billId, billShares);
  }

  const bills = billRows.map<BillDetails>((bill) => ({
    ...bill,
    payments: paymentsByBillId.get(bill.id) ?? [],
    shares: sharesByBillId.get(bill.id) ?? [],
  }));
  const balances = buildMemberBalances(members, bills);
  const transfers = minimizeTransfers(balances);

  return {
    group: mapGroup(groupRow),
    members,
    bills,
    balances,
    transfers,
  } satisfies GroupDetail;
}

export function buildBillDraft(groupId: string, billId?: string) {
  const database = getDatabase();
  const members = database
    .getAllSync<MemberRow>(
      `
        SELECT id, group_id, name, avatar, sort_order, created_at, updated_at
        FROM members
        WHERE group_id = ?
        ORDER BY sort_order ASC, created_at ASC
      `,
      [groupId]
    )
    .map(mapMember);

  if (!billId) {
    const totalCents = 0;
    const billDate = Date.now();
    const billDateParts = formatDateParts(billDate);
    const baseEntries = members.map<EditableAllocation>((member) => ({
      memberId: member.id,
      memberName: member.name,
      memberAvatar: member.avatar,
      sortOrder: member.sortOrder,
      included: false,
      isManual: false,
      amountCents: 0,
      amountInput: centsToInput(0),
    }));

    return {
      groupId,
      name: '',
      totalCents,
      totalInput: '',
      billDate,
      billYearInput: billDateParts.year,
      billMonthInput: billDateParts.month,
      billDayInput: billDateParts.day,
      payments: resetAllocationsEven(baseEntries, totalCents),
      shares: resetAllocationsEven(baseEntries, totalCents),
    } satisfies BillDraft;
  }

  const billRow = database.getFirstSync<BillRow>(
    `
      SELECT id, group_id, name, total_cents, bill_date, created_at, updated_at
      FROM bills
      WHERE id = ?
    `,
    [billId]
  );

  if (!billRow) {
    return null;
  }

  const payments = database
    .getAllSync<AllocationRow>(
      `
        SELECT
          bill_payments.id,
          bill_payments.bill_id,
          bill_payments.member_id,
          bill_payments.amount_cents,
          bill_payments.included,
          bill_payments.is_manual,
          bill_payments.sort_order,
          members.name AS member_name,
          members.avatar AS member_avatar
        FROM bill_payments
        INNER JOIN members ON members.id = bill_payments.member_id
        WHERE bill_payments.bill_id = ?
        ORDER BY bill_payments.sort_order ASC
      `,
      [billId]
    )
    .map(mapAllocation);
  const shares = database
    .getAllSync<AllocationRow>(
      `
        SELECT
          bill_shares.id,
          bill_shares.bill_id,
          bill_shares.member_id,
          bill_shares.amount_cents,
          bill_shares.included,
          bill_shares.is_manual,
          bill_shares.sort_order,
          members.name AS member_name,
          members.avatar AS member_avatar
        FROM bill_shares
        INNER JOIN members ON members.id = bill_shares.member_id
        WHERE bill_shares.bill_id = ?
        ORDER BY bill_shares.sort_order ASC
      `,
      [billId]
    )
    .map(mapAllocation);

  const billDate = billRow.bill_date ?? billRow.created_at;
  const billDateParts = formatDateParts(billDate);

  return {
    billId: billRow.id,
    groupId,
    name: billRow.name,
    totalCents: billRow.total_cents,
    totalInput: centsToInput(billRow.total_cents),
    billDate,
    billYearInput: billDateParts.year,
    billMonthInput: billDateParts.month,
    billDayInput: billDateParts.day,
    payments: buildEditableAllocations(members, payments),
    shares: buildEditableAllocations(members, shares),
  } satisfies BillDraft;
}

export function saveBill(draft: BillDraft) {
  const database = getDatabase();
  const now = Date.now();
  const billId = draft.billId ?? createId('bill');

  database.withTransactionSync(() => {
    if (draft.billId) {
      database.runSync(
        `
          UPDATE bills
          SET name = ?, total_cents = ?, bill_date = ?, updated_at = ?
          WHERE id = ?
        `,
        [draft.name.trim(), draft.totalCents, draft.billDate, now, billId]
      );
      database.runSync(`DELETE FROM bill_payments WHERE bill_id = ?`, [billId]);
      database.runSync(`DELETE FROM bill_shares WHERE bill_id = ?`, [billId]);
    } else {
      database.runSync(
        `
          INSERT INTO bills (id, group_id, name, total_cents, bill_date, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `,
        [billId, draft.groupId, draft.name.trim(), draft.totalCents, draft.billDate, now, now]
      );
    }

    for (const payment of draft.payments) {
      database.runSync(
        `
          INSERT INTO bill_payments
            (id, bill_id, member_id, amount_cents, included, is_manual, sort_order)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `,
        [
          createId('payment'),
          billId,
          payment.memberId,
          payment.amountCents,
          payment.included ? 1 : 0,
          payment.isManual ? 1 : 0,
          payment.sortOrder,
        ]
      );
    }

    for (const share of draft.shares) {
      database.runSync(
        `
          INSERT INTO bill_shares
            (id, bill_id, member_id, amount_cents, included, is_manual, sort_order)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `,
        [
          createId('share'),
          billId,
          share.memberId,
          share.amountCents,
          share.included ? 1 : 0,
          share.isManual ? 1 : 0,
          share.sortOrder,
        ]
      );
    }

    database.runSync(`UPDATE groups SET updated_at = ? WHERE id = ?`, [now, draft.groupId]);
  });

  return billId;
}

export function deleteBill(billId: string, groupId: string) {
  const database = getDatabase();
  const now = Date.now();

  database.withTransactionSync(() => {
    database.runSync(`DELETE FROM bills WHERE id = ?`, [billId]);
    database.runSync(`UPDATE groups SET updated_at = ? WHERE id = ?`, [now, groupId]);
  });
}

export function deleteGroup(groupId: string) {
  const database = getDatabase();

  database.runSync(`DELETE FROM groups WHERE id = ?`, [groupId]);
}

export function removeMember(memberId: string, groupId: string) {
  const database = getDatabase();
  const now = Date.now();
  const activeBillReference = database.getFirstSync<{ bill_id: string }>(
    `
      SELECT bills.id AS bill_id
      FROM bills
      LEFT JOIN bill_payments ON bill_payments.bill_id = bills.id
      LEFT JOIN bill_shares ON bill_shares.bill_id = bills.id
      WHERE bills.group_id = ?
        AND (
          (bill_payments.member_id = ? AND bill_payments.included = 1)
          OR
          (bill_shares.member_id = ? AND bill_shares.included = 1)
        )
      LIMIT 1
    `,
    [groupId, memberId, memberId]
  );

  if (activeBillReference) {
    return false;
  }

  const affectedBills = database.getAllSync<{ id: string; total_cents: number }>(
    `
      SELECT DISTINCT bills.id, bills.total_cents
      FROM bills
      LEFT JOIN bill_payments ON bill_payments.bill_id = bills.id
      LEFT JOIN bill_shares ON bill_shares.bill_id = bills.id
      WHERE bills.group_id = ?
        AND (bill_payments.member_id = ? OR bill_shares.member_id = ?)
    `,
    [groupId, memberId, memberId]
  );

  database.withTransactionSync(() => {
    database.runSync(`DELETE FROM members WHERE id = ? AND group_id = ?`, [memberId, groupId]);

    for (const bill of affectedBills) {
      const paymentRows = database.getAllSync<RawAllocationRow>(
        `
          SELECT id, bill_id, member_id, amount_cents, included, is_manual, sort_order
          FROM bill_payments
          WHERE bill_id = ?
          ORDER BY sort_order ASC
        `,
        [bill.id]
      );
      const shareRows = database.getAllSync<RawAllocationRow>(
        `
          SELECT id, bill_id, member_id, amount_cents, included, is_manual, sort_order
          FROM bill_shares
          WHERE bill_id = ?
          ORDER BY sort_order ASC
        `,
        [bill.id]
      );
      const includedPayments = paymentRows.filter((row) => toBoolean(row.included));
      const includedShares = shareRows.filter((row) => toBoolean(row.included));

      if (includedPayments.length === 0 || includedShares.length === 0) {
        database.runSync(`DELETE FROM bills WHERE id = ?`, [bill.id]);
        continue;
      }

      const normalizedPayments = normalizeStoredAllocations(paymentRows, bill.total_cents);
      const normalizedShares = normalizeStoredAllocations(shareRows, bill.total_cents);

      for (const payment of normalizedPayments) {
        database.runSync(
          `
            UPDATE bill_payments
            SET amount_cents = ?, included = ?, is_manual = ?, sort_order = ?
            WHERE bill_id = ? AND member_id = ?
          `,
          [
            payment.amountCents,
            payment.included,
            payment.isManual,
            payment.sortOrder,
            bill.id,
            payment.memberId,
          ]
        );
      }

      for (const share of normalizedShares) {
        database.runSync(
          `
            UPDATE bill_shares
            SET amount_cents = ?, included = ?, is_manual = ?, sort_order = ?
            WHERE bill_id = ? AND member_id = ?
          `,
          [
            share.amountCents,
            share.included,
            share.isManual,
            share.sortOrder,
            bill.id,
            share.memberId,
          ]
        );
      }
    }

    database.runSync(`UPDATE groups SET updated_at = ? WHERE id = ?`, [now, groupId]);
  });

  return true;
}
