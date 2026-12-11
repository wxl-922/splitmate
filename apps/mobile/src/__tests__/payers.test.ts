import { describe, expect, it } from 'vitest';

import { summarizePayers } from '../lib/payers';
import type { BillParticipant } from '../types';

function payment(memberName: string, included = true): BillParticipant {
  return {
    id: memberName,
    billId: 'bill',
    memberId: memberName,
    memberName,
    memberAvatar: '🐶',
    amountCents: 100,
    included,
    isManual: false,
    sortOrder: 0,
  };
}

function summarize(payments: BillParticipant[]) {
  const { visiblePayers, hiddenCount } = summarizePayers({ payments });
  return { names: visiblePayers.map((payer) => payer.memberName), hiddenCount };
}

describe('summarizePayers', () => {
  it('lists up to two payers', () => {
    expect(summarize([payment('Alex')])).toEqual({ names: ['Alex'], hiddenCount: 0 });
    expect(summarize([payment('Alex'), payment('Mia')])).toEqual({
      names: ['Alex', 'Mia'],
      hiddenCount: 0,
    });
  });

  it('counts the payers that do not fit', () => {
    expect(summarize(['Alex', 'Mia', 'Leo', 'Zoe'].map((name) => payment(name)))).toEqual({
      names: ['Alex', 'Mia'],
      hiddenCount: 2,
    });
  });

  it('skips members who did not pay', () => {
    expect(summarize([payment('Alex', false), payment('Mia')])).toEqual({
      names: ['Mia'],
      hiddenCount: 0,
    });
  });
});
