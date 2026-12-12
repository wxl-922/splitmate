import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('expo-sqlite', async () => {
  const { createSqliteAdapter } = await import('./helpers/sqliteAdapter');
  const adapter = createSqliteAdapter();
  return { openDatabaseSync: () => adapter, __adapter: adapter };
});

import * as SQLite from 'expo-sqlite';

import { DEFAULT_AVATAR } from '../lib/avatar';
import { getDatabase, initializeDatabase } from '../lib/database';
import {
  buildBillDraft,
  createGroup,
  createMember,
  createSavedGroup,
  createSavedGroupMember,
  createTransfer,
  deleteBill,
  deleteGroup,
  getGroupDetail,
  getSavedGroupDetail,
  groupNameExists,
  listGroups,
  memberNameExists,
  removeMember,
  saveBill,
  savedGroupMemberNameExists,
  savedGroupNameExists,
  updateMember,
  updateSavedGroupMember,
} from '../lib/repository';
import { rebalanceAllocations } from '../lib/split';
import type { BillDraft, EditableAllocation, Member } from '../types';
import { expectBillBalanced, expectNetZero, expectTransfersSettle } from './helpers/invariants';
import { createRandom } from './helpers/prng';

const adapter = (SQLite as unknown as { __adapter: { reset(): void } }).__adapter;

beforeEach(() => {
  adapter.reset();
  initializeDatabase();
});

function count(table: string) {
  return getDatabase().getFirstSync<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table}`)!.n;
}

function groupWith(...names: string[]) {
  const group = createGroup('Trip');
  const members = names.map((name) => createMember(group.id, name, ''));
  return { group, members };
}

/** A bill draft with the given payers and sharers (member index → cents, or null for auto). */
function draftFor(
  groupId: string,
  name: string,
  totalCents: number,
  payers: Record<number, number | null>,
  sharers: Record<number, number | null>
): BillDraft {
  const draft = buildBillDraft(groupId)!;

  function apply(entries: EditableAllocation[], picks: Record<number, number | null>) {
    return rebalanceAllocations(
      entries.map((entry, index) =>
        index in picks
          ? { ...entry, included: true, isManual: picks[index] !== null, amountCents: picks[index] ?? 0 }
          : entry
      ),
      totalCents
    );
  }

  return {
    ...draft,
    name,
    totalCents,
    totalInput: (totalCents / 100).toFixed(2),
    payments: apply(draft.payments, payers),
    shares: apply(draft.shares, sharers),
  };
}

function expectGroupConsistent(groupId: string) {
  const detail = getGroupDetail(groupId)!;

  detail.bills.forEach((bill) => expectBillBalanced(bill, bill.name));
  expectNetZero(detail.balances);
  expectTransfersSettle(detail.balances, detail.transfers);

  return detail;
}

describe('amounts stored and read back', () => {
  it('keeps every bill balanced and the group settled through random saves and transfers', () => {
    const random = createRandom(99);

    for (let run = 0; run < 15; run += 1) {
      adapter.reset();
      initializeDatabase();
      const { group, members } = groupWith('A', 'B', 'C', 'D');

      for (let index = 0; index < 6; index += 1) {
        const total = random.int(1, 200_000);
        const payers = Object.fromEntries(
          random.shuffle([0, 1, 2, 3]).slice(0, random.int(1, 4)).map((i) => [i, null])
        );
        const sharers = Object.fromEntries(
          random.shuffle([0, 1, 2, 3]).slice(0, random.int(1, 4)).map((i) => [i, null])
        );
        saveBill(draftFor(group.id, `bill ${index}`, total, payers, sharers));
      }

      const [from, to] = random.shuffle(members);
      createTransfer(group.id, from.id, to.id, random.int(1, 50_000));

      const detail = expectGroupConsistent(group.id);
      const summary = listGroups().find((entry) => entry.id === group.id)!;

      expect(summary.totalCents).toBe(detail.bills.reduce((total, bill) => total + bill.totalCents, 0));
      expect(summary.billCount).toBe(6);
      expect(summary.pendingTransferCount).toBe(detail.transfers.length);
    }
  });

  it('splits 100.00 three ways as 33.34 / 33.33 / 33.33 and suggests the right transfers', () => {
    const { group, members } = groupWith('A', 'B', 'C');
    saveBill(draftFor(group.id, 'Dinner', 10000, { 0: null }, { 0: null, 1: null, 2: null }));

    const detail = expectGroupConsistent(group.id);

    expect(detail.bills[0].shares.map((share) => share.amountCents)).toEqual([3334, 3333, 3333]);
    expect(detail.transfers.map((entry) => [entry.fromMemberId, entry.toMemberId, entry.amountCents])).toEqual([
      [members[1].id, members[0].id, 3333],
      [members[2].id, members[0].id, 3333],
    ]);
  });

  it('replaces the allocation rows when a bill is saved again instead of adding to them', () => {
    const { group } = groupWith('A', 'B', 'C');
    const billId = saveBill(draftFor(group.id, 'Dinner', 9000, { 0: null }, { 0: null, 1: null, 2: null }));

    saveBill({ ...buildBillDraft(group.id, billId)!, name: 'Dinner again' });
    saveBill({ ...buildBillDraft(group.id, billId)!, name: 'Dinner again' });

    expect(count('bill_payments')).toBe(3);
    expect(count('bill_shares')).toBe(3);
    expectGroupConsistent(group.id);
  });

  it('reads back exactly what was saved', () => {
    const { group } = groupWith('A', 'B');
    const draft = draftFor(group.id, 'Taxi', 1234, { 0: 1000, 1: null }, { 1: null });
    const billId = saveBill(draft);
    const reloaded = buildBillDraft(group.id, billId)!;

    expect(reloaded.totalCents).toBe(1234);
    expect(reloaded.payments.map((entry) => [entry.included, entry.amountCents])).toEqual([
      [true, 1000],
      [true, 234],
    ]);
    expect(reloaded.shares.map((entry) => [entry.included, entry.amountCents])).toEqual([
      [false, 0],
      [true, 1234],
    ]);
  });

  it('refuses transfers to yourself, of nothing, or across groups', () => {
    const { group, members } = groupWith('A', 'B');
    const other = groupWith('C');

    expect(createTransfer(group.id, members[0].id, members[0].id, 100)).toBe(false);
    expect(createTransfer(group.id, members[0].id, members[1].id, 0)).toBe(false);
    expect(createTransfer(group.id, members[0].id, members[1].id, -5)).toBe(false);
    expect(createTransfer(group.id, members[0].id, other.members[0].id, 100)).toBe(false);
    expect(count('transfers')).toBe(0);
  });
});

describe('removing members and deleting', () => {
  it('will not remove a member who is part of a bill or a transfer', () => {
    const { group, members } = groupWith('A', 'B', 'C');
    saveBill(draftFor(group.id, 'Dinner', 3000, { 0: null }, { 0: null, 1: null }));
    createTransfer(group.id, members[1].id, members[0].id, 100);

    expect(removeMember(members[0].id, group.id)).toBe(false);
    expect(removeMember(members[1].id, group.id)).toBe(false);
    expect(getGroupDetail(group.id)!.members).toHaveLength(3);
  });

  it('removes a member who was never included and keeps every bill balanced', () => {
    const { group, members } = groupWith('A', 'B', 'C');
    saveBill(draftFor(group.id, 'Dinner', 1000, { 0: null }, { 0: null, 1: null }));

    expect(removeMember(members[2].id, group.id)).toBe(true);

    const detail = expectGroupConsistent(group.id);
    expect(detail.members).toHaveLength(2);
    expect(count('bill_payments')).toBe(2);
    expect(detail.bills[0].shares.map((share) => share.amountCents)).toEqual([500, 500]);
  });

  it('cascades a group delete to everything in it', () => {
    const { group, members } = groupWith('A', 'B');
    saveBill(draftFor(group.id, 'Dinner', 1000, { 0: null }, { 0: null, 1: null }));
    createTransfer(group.id, members[1].id, members[0].id, 500);

    deleteGroup(group.id);

    for (const table of ['groups', 'members', 'bills', 'bill_payments', 'bill_shares', 'transfers']) {
      expect(count(table), table).toBe(0);
    }
  });

  it('cascades a bill delete to its allocation rows', () => {
    const { group } = groupWith('A', 'B');
    const billId = saveBill(draftFor(group.id, 'Dinner', 1000, { 0: null }, { 0: null, 1: null }));

    deleteBill(billId, group.id);

    expect(count('bill_payments') + count('bill_shares')).toBe(0);
    expectGroupConsistent(group.id);
  });
});

describe('duplicate data', () => {
  it('finds duplicate group and member names whatever the case or spacing', () => {
    const { group, members } = groupWith('Alice');

    expect(groupNameExists('  trip ')).toBe(true);
    expect(groupNameExists('TRIP', group.id)).toBe(false);
    expect(memberNameExists(group.id, ' ALICE')).toBe(true);
    expect(memberNameExists(group.id, 'alice', members[0].id)).toBe(false);
    expect(memberNameExists(createGroup('Other').id, 'Alice')).toBe(false);
  });

  it('finds duplicate names with accented and non-Latin letters too', () => {
    const { group } = groupWith('Émile', 'Ωmega');

    expect(memberNameExists(group.id, 'émile')).toBe(true);
    expect(memberNameExists(group.id, 'ωMEGA')).toBe(true);
    createGroup('Été');
    expect(groupNameExists('été')).toBe(true);
  });

  it('finds duplicate saved group and saved member names', () => {
    const saved = createSavedGroup('Roommates');
    createSavedGroupMember(saved.id, 'Bob', '');

    expect(savedGroupNameExists('roommates ')).toBe(true);
    expect(savedGroupNameExists('ROOMMATES', saved.id)).toBe(false);
    expect(savedGroupMemberNameExists(saved.id, 'BOB')).toBe(true);
  });

  it('refuses a bill that lists the same member twice', () => {
    const { group } = groupWith('A', 'B');
    const draft = draftFor(group.id, 'Dinner', 1000, { 0: null }, { 0: null, 1: null });

    expect(() => saveBill({ ...draft, payments: [...draft.payments, draft.payments[0]] })).toThrow();
    expect(count('bills')).toBe(0);
  });

  it('clears duplicate allocation rows left in older databases when the index is added', () => {
    const { group, members } = groupWith('A', 'B');
    const billId = saveBill(draftFor(group.id, 'Dinner', 1000, { 0: null }, { 0: null, 1: null }));
    const database = getDatabase();

    database.execSync('DROP INDEX bill_shares_bill_member_unique');
    database.runSync(
      `INSERT INTO bill_shares (id, bill_id, member_id, amount_cents, included, is_manual, sort_order)
       VALUES ('dup', ?, ?, 500, 1, 0, 0)`,
      [billId, members[0].id]
    );
    initializeDatabase();

    expect(count('bill_shares')).toBe(2);
    expectGroupConsistent(group.id);
  });

  it('refuses a second allocation row for the same member at the database level', () => {
    const { group, members } = groupWith('A', 'B');
    const billId = saveBill(draftFor(group.id, 'Dinner', 1000, { 0: null }, { 0: null, 1: null }));

    expect(() =>
      getDatabase().runSync(
        `INSERT INTO bill_shares (id, bill_id, member_id, amount_cents, included, is_manual, sort_order)
         VALUES ('dup', ?, ?, 500, 1, 0, 0)`,
        [billId, members[0].id]
      )
    ).toThrow();
  });
});

describe('empty data', () => {
  it('summarizes an empty group with zeros', () => {
    const group = createGroup('Empty');
    const detail = getGroupDetail(group.id)!;

    expect(detail).toMatchObject({ members: [], bills: [], balances: [], transfers: [] });
    expect(listGroups()[0]).toMatchObject({
      memberCount: 0,
      billCount: 0,
      totalCents: 0,
      pendingTransferCount: 0,
    });
    expect(buildBillDraft(group.id)).toMatchObject({ payments: [], shares: [] });
  });

  it('returns nothing for groups and bills that do not exist', () => {
    expect(getGroupDetail('missing')).toBeNull();
    expect(buildBillDraft(createGroup('G').id, 'missing')).toBeNull();
    expect(getSavedGroupDetail('missing')).toBeNull();
  });

  it.each(['', '   '])('refuses to store the name %j', (name) => {
    const { group, members } = groupWith('A');
    const saved = createSavedGroup('Saved');

    expect(() => createGroup(name)).toThrow();
    expect(() => createMember(group.id, name, '')).toThrow();
    expect(() => updateMember(members[0].id, group.id, name, '')).toThrow();
    expect(() => createSavedGroup(name)).toThrow();
    expect(() => createSavedGroupMember(saved.id, name, '')).toThrow();
    expect(() =>
      saveBill({ ...draftFor(group.id, 'x', 100, { 0: null }, { 0: null }), name })
    ).toThrow();
    expect(count('groups')).toBe(1);
    expect(count('saved_groups')).toBe(1);
    expect(getGroupDetail(group.id)!.members[0].name).toBe('A');
  });

  it('gives members without an avatar the default blue letter avatar', () => {
    const { group } = groupWith('Alice');
    const saved = createSavedGroup('Saved');
    const created = createMember(group.id, 'Bob', '   ');
    createSavedGroupMember(saved.id, 'Cara', '');
    updateMember(created.id, group.id, 'Bob', '');

    const avatars = getGroupDetail(group.id)!.members.map((entry: Member) => entry.avatar);
    const savedMember = getSavedGroupDetail(saved.id)!.members[0];
    updateSavedGroupMember(savedMember.id, saved.id, 'Cara', ' ');

    expect(avatars).toEqual([DEFAULT_AVATAR, DEFAULT_AVATAR]);
    expect(getSavedGroupDetail(saved.id)!.members[0].avatar).toBe(DEFAULT_AVATAR);
  });

  it('keeps an avatar the member chose', () => {
    const { group } = groupWith();
    createMember(group.id, 'Dog', '🐶');

    expect(getGroupDetail(group.id)!.members[0].avatar).toBe('🐶');
  });
});
