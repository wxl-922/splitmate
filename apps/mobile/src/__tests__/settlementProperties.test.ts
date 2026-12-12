import { describe, expect, it } from 'vitest';

import { buildMemberBillActivity } from '../lib/memberActivity';
import { buildMemberBalances, minimizeTransfers } from '../lib/settlement';
import { splitEvenly } from '../lib/split';
import type { BillDetails, MemberBalance } from '../types';
import { bill, member, participant, transfer } from './helpers/fixtures';
import { expectBillBalanced, expectNetZero, expectTransfersSettle } from './helpers/invariants';
import { createRandom, type Random } from './helpers/prng';

const members = ['a', 'b', 'c', 'd', 'e'].map((id, index) => member(id, index));

/** Splits a total into `count` random non-negative whole-cent parts. */
function randomParts(random: Random, total: number, count: number) {
  const cuts = Array.from({ length: count - 1 }, () => random.int(0, total)).sort(
    (left, right) => left - right
  );
  return [...cuts, total].map((cut, index) => cut - (index === 0 ? 0 : cuts[index - 1]));
}

function randomBill(random: Random, id: string): BillDetails {
  const total = random.int(1, 500_000);
  const payers = random.shuffle(members).slice(0, random.int(1, members.length));
  const sharers = random.shuffle(members).slice(0, random.int(1, members.length));
  const paid = randomParts(random, total, payers.length);
  const shares = random.bool()
    ? splitEvenly(
        total,
        sharers.map((entry) => ({ memberId: entry.id, sortOrder: entry.sortOrder }))
      )
    : new Map(randomParts(random, total, sharers.length).map((cents, i) => [sharers[i].id, cents]));

  return bill(
    id,
    total,
    payers.map((entry, index) => [entry.id, paid[index]]),
    sharers.map((entry) => [entry.id, shares.get(entry.id)!])
  );
}

describe('settlement properties', () => {
  it('balances to zero and settles completely for random groups of bills and transfers', () => {
    const random = createRandom(11);

    for (let run = 0; run < 300; run += 1) {
      const bills = Array.from({ length: random.int(0, 8) }, (_, index) =>
        randomBill(random, `bill${index}`)
      );
      const transfers = Array.from({ length: random.int(0, 4) }, () => {
        const [from, to] = random.shuffle(members);
        return transfer(from.id, to.id, random.int(1, 100_000));
      });

      bills.forEach((entry) => expectBillBalanced(entry, entry.id));

      const balances = buildMemberBalances(members, bills, transfers);
      const suggested = minimizeTransfers(balances);
      const totalBills = bills.reduce((total, entry) => total + entry.totalCents, 0);

      expect(balances.reduce((total, entry) => total + entry.paidCents, 0)).toBe(totalBills);
      expect(balances.reduce((total, entry) => total + entry.owedCents, 0)).toBe(totalBills);
      expectNetZero(balances);
      expectTransfersSettle(balances, suggested);

      // Recording every suggested transfer leaves nothing to settle.
      const settled = buildMemberBalances(members, bills, [
        ...transfers,
        ...suggested.map((entry) => transfer(entry.fromMemberId, entry.toMemberId, entry.amountCents)),
      ]);
      expect(settled.every((entry) => entry.netCents === 0)).toBe(true);
      expect(minimizeTransfers(settled)).toEqual([]);
    }
  });

  it('moves the sender up and the receiver down when a transfer is recorded', () => {
    const bills = [bill('dinner', 10000, [['b', 10000]], [['a', 5000], ['b', 5000]])];
    const before = buildMemberBalances(members, bills);
    const after = buildMemberBalances(members, bills, [transfer('a', 'b', 2000)]);

    expect(before.find((entry) => entry.memberId === 'a')?.netCents).toBe(-5000);
    expect(after.find((entry) => entry.memberId === 'a')?.netCents).toBe(-3000);
    expect(after.find((entry) => entry.memberId === 'b')?.netCents).toBe(3000);
  });

  it('turns an overpayment into a transfer back the other way', () => {
    const bills = [bill('dinner', 10000, [['b', 10000]], [['a', 5000], ['b', 5000]])];
    const balances = buildMemberBalances(members, bills, [transfer('a', 'b', 7000)]);

    expect(minimizeTransfers(balances)).toMatchObject([
      { fromMemberId: 'b', toMemberId: 'a', amountCents: 2000 },
    ]);
  });

  it('ignores amounts on excluded rows', () => {
    const dinner = bill('dinner', 1000, [['a', 1000]], [['a', 500], ['b', 500]]);
    dinner.payments.push(participant('c', 9999, { included: false }));
    dinner.shares.push(participant('d', 9999, { included: false }));

    const balances = buildMemberBalances(members, [dinner]);

    expect(balances.find((entry) => entry.memberId === 'c')).toMatchObject({ paidCents: 0 });
    expect(balances.find((entry) => entry.memberId === 'd')).toMatchObject({ owedCents: 0 });
    expectNetZero(balances);
  });

  it('stops cleanly on unbalanced data instead of looping or going negative', () => {
    const balances: MemberBalance[] = [
      { memberId: 'a', memberName: 'A', memberAvatar: '', paidCents: 0, owedCents: 0, netCents: 500 },
      { memberId: 'b', memberName: 'B', memberAvatar: '', paidCents: 0, owedCents: 0, netCents: -200 },
    ];
    const transfers = minimizeTransfers(balances);

    expect(transfers).toMatchObject([{ fromMemberId: 'b', toMemberId: 'a', amountCents: 200 }]);
  });

  it('agrees with member activity on what each member paid and spent', () => {
    const random = createRandom(12);

    for (let run = 0; run < 100; run += 1) {
      const bills = Array.from({ length: random.int(1, 6) }, (_, index) =>
        randomBill(random, `bill${index}`)
      );
      const balances = buildMemberBalances(members, bills);

      for (const balance of balances) {
        const activity = buildMemberBillActivity(bills, balance.memberId);
        expect(activity.reduce((total, entry) => total + entry.paidCents, 0)).toBe(balance.paidCents);
        expect(activity.reduce((total, entry) => total + entry.spentCents, 0)).toBe(balance.owedCents);
      }
    }
  });
});
