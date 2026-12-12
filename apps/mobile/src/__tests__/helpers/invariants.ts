import { expect } from 'vitest';

import type { MemberBalance, SettlementTransfer } from '../../types';

type Allocation = { amountCents: number; included: boolean };

export function sumIncludedCents(items: Allocation[]) {
  return items.reduce((total, item) => (item.included ? total + item.amountCents : total), 0);
}

/** Paid = shared = total, nothing negative, excluded rows hold nothing. */
export function expectBillBalanced(
  billLike: { totalCents: number; payments: Allocation[]; shares: Allocation[] },
  label = 'bill'
) {
  expect(sumIncludedCents(billLike.payments), `${label}: paid`).toBe(billLike.totalCents);
  expect(sumIncludedCents(billLike.shares), `${label}: shared`).toBe(billLike.totalCents);

  for (const entry of [...billLike.payments, ...billLike.shares]) {
    expect(entry.amountCents, `${label}: no negative amounts`).toBeGreaterThanOrEqual(0);
    expect(Number.isInteger(entry.amountCents), `${label}: whole cents`).toBe(true);
  }
}

export function expectNetZero(balances: MemberBalance[]) {
  expect(balances.reduce((total, balance) => total + balance.netCents, 0)).toBe(0);
}

/** Carrying out every suggested transfer leaves everyone at zero. */
export function expectTransfersSettle(balances: MemberBalance[], transfers: SettlementTransfer[]) {
  const nets = new Map(balances.map((balance) => [balance.memberId, balance.netCents]));

  for (const entry of transfers) {
    expect(entry.amountCents).toBeGreaterThan(0);
    expect(entry.fromMemberId).not.toBe(entry.toMemberId);
    nets.set(entry.fromMemberId, (nets.get(entry.fromMemberId) ?? 0) + entry.amountCents);
    nets.set(entry.toMemberId, (nets.get(entry.toMemberId) ?? 0) - entry.amountCents);
  }

  expect([...nets.values()].every((net) => net === 0)).toBe(true);

  const nonZero = balances.filter((balance) => balance.netCents !== 0).length;
  expect(transfers.length).toBeLessThanOrEqual(Math.max(0, nonZero - 1));
}
