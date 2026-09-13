import { describe, expect, it } from 'vitest';

import { buildMemberBillActivity } from '../lib/memberActivity';
import type { BillDetails, BillParticipant } from '../types';

function participant(memberId: string, amountCents: number, included = true): BillParticipant {
  return {
    id: `${memberId}-${amountCents}`,
    billId: 'bill',
    memberId,
    memberName: memberId,
    memberAvatar: '',
    amountCents,
    included,
    isManual: false,
    sortOrder: 0,
  };
}

function bill(
  id: string,
  billDate: number,
  payments: BillParticipant[],
  shares: BillParticipant[]
): BillDetails {
  return {
    id,
    groupId: 'group',
    name: id,
    totalCents: 1000,
    billDate,
    createdAt: billDate,
    updatedAt: billDate,
    payments,
    shares,
  };
}

describe('member bill activity', () => {
  it('returns the member payment and spending for each involved bill in newest-first order', () => {
    const activity = buildMemberBillActivity(
      [
        bill('older', 10, [participant('member', 1000)], [participant('member', 400)]),
        bill('unrelated', 30, [participant('other', 1000)], [participant('other', 1000)]),
        bill('newer', 20, [participant('other', 1000)], [participant('member', 600)]),
      ],
      'member'
    );

    expect(activity.map(({ bill: entry, paidCents, spentCents }) => [
      entry.id,
      paidCents,
      spentCents,
    ])).toEqual([
      ['newer', 0, 600],
      ['older', 1000, 400],
    ]);
  });

  it('keeps an included zero-cent share caused by rounding', () => {
    const activity = buildMemberBillActivity(
      [bill('one-cent', 10, [participant('other', 1)], [participant('member', 0)])],
      'member'
    );

    expect(activity).toHaveLength(1);
    expect(activity[0]).toMatchObject({ paidCents: 0, spentCents: 0 });
  });

  it('ignores excluded allocation records', () => {
    const activity = buildMemberBillActivity(
      [bill('excluded', 10, [participant('member', 1000, false)], [])],
      'member'
    );

    expect(activity).toEqual([]);
  });
});
