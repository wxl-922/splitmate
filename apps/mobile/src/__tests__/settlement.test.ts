import { describe, expect, it } from 'vitest';

import type {
  BillDetails,
  BillParticipant,
  Member,
  MemberBalance,
  SettlementTransfer,
  TransferRecord,
} from '../types';
import { buildMemberBalances, minimizeTransfers } from '../lib/settlement';
import { splitEvenly } from '../lib/split';

const members: Member[] = [
  member('a', 'A', 0),
  member('b', 'B', 1),
  member('c', 'C', 2),
  member('d', 'D', 3),
];

function member(id: string, name: string, sortOrder: number): Member {
  return {
    id,
    groupId: 'group',
    name,
    avatar: '',
    sortOrder,
    createdAt: 0,
    updatedAt: 0,
  };
}

function participant(memberId: string, amountCents: number, sortOrder: number): BillParticipant {
  const foundMember = members.find((entry) => entry.id === memberId);

  return {
    id: `${memberId}-${amountCents}-${sortOrder}`,
    billId: 'bill',
    memberId,
    memberName: foundMember?.name ?? memberId,
    memberAvatar: foundMember?.avatar ?? '',
    amountCents,
    included: true,
    isManual: true,
    sortOrder,
  };
}

function bill(
  id: string,
  totalCents: number,
  payments: Array<[memberId: string, amountCents: number]>,
  shares: Array<[memberId: string, amountCents: number]>
): BillDetails {
  return {
    id,
    groupId: 'group',
    name: id,
    totalCents,
    billDate: 0,
    createdAt: 0,
    updatedAt: 0,
    payments: payments.map(([memberId, amountCents], index) =>
      participant(memberId, amountCents, index)
    ),
    shares: shares.map(([memberId, amountCents], index) => participant(memberId, amountCents, index)),
  };
}

function evenShares(totalCents: number, memberIds: string[]) {
  const allocations = splitEvenly(
    totalCents,
    memberIds.map((memberId, sortOrder) => ({ memberId, sortOrder }))
  );

  return memberIds.map((memberId) => [memberId, allocations.get(memberId) ?? 0] as [string, number]);
}

function recordedTransfer(
  fromMemberId: string,
  toMemberId: string,
  amountCents: number
): TransferRecord {
  const fromMember = members.find((entry) => entry.id === fromMemberId)!;
  const toMember = members.find((entry) => entry.id === toMemberId)!;

  return {
    id: `${fromMemberId}-${toMemberId}-${amountCents}`,
    groupId: 'group',
    fromMemberId,
    fromMemberName: fromMember.name,
    fromMemberAvatar: fromMember.avatar,
    toMemberId,
    toMemberName: toMember.name,
    toMemberAvatar: toMember.avatar,
    amountCents,
    transferredAt: 0,
    createdAt: 0,
  };
}

function sumAmounts(items: Array<{ amountCents: number; included: boolean }>) {
  return items.reduce((total, item) => (item.included ? total + item.amountCents : total), 0);
}

function assertBillIsBalanced(billDetails: BillDetails) {
  expect(sumAmounts(billDetails.payments), `${billDetails.name} paidBy sum`).toBe(
    billDetails.totalCents
  );
  expect(sumAmounts(billDetails.shares), `${billDetails.name} sharedBy sum`).toBe(
    billDetails.totalCents
  );
}

function assertBalancesMatchBills(balances: MemberBalance[], bills: BillDetails[]) {
  const totalPaid = balances.reduce((total, balance) => total + balance.paidCents, 0);
  const totalOwed = balances.reduce((total, balance) => total + balance.owedCents, 0);
  const totalBills = bills.reduce((total, billDetails) => total + billDetails.totalCents, 0);

  expect(totalPaid).toBe(totalBills);
  expect(totalOwed).toBe(totalBills);
  expect(balances.reduce((total, balance) => total + balance.netCents, 0)).toBe(0);
}

function assertTransfersResolveBalances(
  balances: MemberBalance[],
  transfers: SettlementTransfer[]
) {
  const resolvedNets = new Map(balances.map((balance) => [balance.memberId, balance.netCents]));
  const totalReceivable = balances
    .filter((balance) => balance.netCents > 0)
    .reduce((total, balance) => total + balance.netCents, 0);
  const totalPayable = balances
    .filter((balance) => balance.netCents < 0)
    .reduce((total, balance) => total + Math.abs(balance.netCents), 0);

  expect(totalReceivable).toBe(totalPayable);
  expect(transfers.reduce((total, transfer) => total + transfer.amountCents, 0)).toBe(
    totalReceivable
  );

  for (const transfer of transfers) {
    expect(transfer.amountCents).toBeGreaterThan(0);
    resolvedNets.set(
      transfer.fromMemberId,
      (resolvedNets.get(transfer.fromMemberId) ?? 0) + transfer.amountCents
    );
    resolvedNets.set(
      transfer.toMemberId,
      (resolvedNets.get(transfer.toMemberId) ?? 0) - transfer.amountCents
    );
  }

  expect([...resolvedNets.values()]).toEqual(balances.map(() => 0));
}

function settle(bills: BillDetails[]) {
  for (const billDetails of bills) {
    assertBillIsBalanced(billDetails);
  }

  const balances = buildMemberBalances(members, bills);
  const transfers = minimizeTransfers(balances);

  assertBalancesMatchBills(balances, bills);
  assertTransfersResolveBalances(balances, transfers);

  return { balances, transfers };
}

describe('settlement calculations', () => {
  it('subtracts recorded transfers before generating the remaining settlement', () => {
    const bills = [bill('dinner', 10000, [['a', 10000]], evenShares(10000, ['a', 'b']))];
    const balances = buildMemberBalances(members, bills, [
      recordedTransfer('b', 'a', 2000),
    ]);

    expect(balances.map((balance) => [balance.memberId, balance.netCents])).toEqual([
      ['a', 3000],
      ['b', -3000],
      ['c', 0],
      ['d', 0],
    ]);
    expect(minimizeTransfers(balances)).toEqual([
      expect.objectContaining({ fromMemberId: 'b', toMemberId: 'a', amountCents: 3000 }),
    ]);
  });

  it('shows no remaining settlement after a full transfer is recorded', () => {
    const bills = [bill('dinner', 10000, [['a', 10000]], evenShares(10000, ['a', 'b']))];
    const balances = buildMemberBalances(members, bills, [recordedTransfer('b', 'a', 5000)]);

    expect(balances.map((balance) => balance.netCents)).toEqual([0, 0, 0, 0]);
    expect(minimizeTransfers(balances)).toEqual([]);
  });

  it('keeps a zero-dollar bill balanced with no settlement transfers', () => {
    const { balances, transfers } = settle([bill('zero', 0, [['a', 0]], evenShares(0, ['a', 'b']))]);

    expect(balances.map((balance) => balance.netCents)).toEqual([0, 0, 0, 0]);
    expect(transfers).toEqual([]);
  });

  it('handles a one-cent bill without losing or creating money', () => {
    const { balances, transfers } = settle([
      bill('one-cent', 1, [['b', 1]], evenShares(1, ['a', 'b'])),
    ]);

    expect(balances.find((balance) => balance.memberId === 'a')?.netCents).toBe(-1);
    expect(balances.find((balance) => balance.memberId === 'b')?.netCents).toBe(1);
    expect(transfers).toEqual([
      expect.objectContaining({
        fromMemberId: 'a',
        toMemberId: 'b',
        amountCents: 1,
      }),
    ]);
  });

  it('splits three cents between two people and settles the exact rounded cent', () => {
    const { balances, transfers } = settle([
      bill('three-cents', 3, [['a', 3]], evenShares(3, ['a', 'b'])),
    ]);

    expect(balances.find((balance) => balance.memberId === 'a')?.netCents).toBe(1);
    expect(balances.find((balance) => balance.memberId === 'b')?.netCents).toBe(-1);
    expect(transfers).toEqual([
      expect.objectContaining({
        fromMemberId: 'b',
        toMemberId: 'a',
        amountCents: 1,
      }),
    ]);
  });

  it('splits one hundred dollars between three people with deterministic rounding', () => {
    const { balances, transfers } = settle([
      bill('hundred-three-ways', 10000, [['a', 10000]], evenShares(10000, ['a', 'b', 'c'])),
    ]);

    expect(balances.map((balance) => [balance.memberId, balance.netCents])).toEqual([
      ['a', 6666],
      ['b', -3333],
      ['c', -3333],
      ['d', 0],
    ]);
    expect(transfers).toEqual([
      expect.objectContaining({ fromMemberId: 'b', toMemberId: 'a', amountCents: 3333 }),
      expect.objectContaining({ fromMemberId: 'c', toMemberId: 'a', amountCents: 3333 }),
    ]);
  });

  it('settles multiple payers and multiple participants with uneven paid amounts', () => {
    const { balances, transfers } = settle([
      bill(
        'multiple-payers',
        9000,
        [
          ['a', 5000],
          ['b', 4000],
        ],
        evenShares(9000, ['a', 'b', 'c'])
      ),
    ]);

    expect(balances.map((balance) => [balance.memberId, balance.netCents])).toEqual([
      ['a', 2000],
      ['b', 1000],
      ['c', -3000],
      ['d', 0],
    ]);
    expect(transfers).toEqual([
      expect.objectContaining({ fromMemberId: 'c', toMemberId: 'a', amountCents: 2000 }),
      expect.objectContaining({ fromMemberId: 'c', toMemberId: 'b', amountCents: 1000 }),
    ]);
  });

  it('handles users who both paid and owe across multiple bills', () => {
    const { balances, transfers } = settle([
      bill('dinner', 6000, [['a', 6000]], evenShares(6000, ['a', 'b', 'c'])),
      bill(
        'taxi',
        4500,
        [
          ['b', 3000],
          ['c', 1500],
        ],
        evenShares(4500, ['a', 'b', 'c'])
      ),
    ]);

    expect(balances.map((balance) => [balance.memberId, balance.netCents])).toEqual([
      ['a', 2500],
      ['b', -500],
      ['c', -2000],
      ['d', 0],
    ]);
    expect(transfers).toEqual([
      expect.objectContaining({ fromMemberId: 'c', toMemberId: 'a', amountCents: 2000 }),
      expect.objectContaining({ fromMemberId: 'b', toMemberId: 'a', amountCents: 500 }),
    ]);
  });

  it('minimizes transfers while resolving all creditor and debtor balances exactly', () => {
    const { transfers } = settle([
      bill(
        'minimize',
        20000,
        [
          ['a', 12000],
          ['b', 8000],
        ],
        [
          ['a', 5000],
          ['b', 5000],
          ['c', 9000],
          ['d', 1000],
        ]
      ),
    ]);

    expect(transfers).toEqual(expect.arrayContaining([
      expect.objectContaining({ fromMemberId: 'c', toMemberId: 'a', amountCents: 7000 }),
      expect.objectContaining({ fromMemberId: 'd', toMemberId: 'b', amountCents: 1000 }),
      expect.objectContaining({ fromMemberId: 'c', toMemberId: 'b', amountCents: 2000 }),
    ]));
    expect(transfers).toHaveLength(3);
  });
});
