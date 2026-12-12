import { describe, expect, it } from 'vitest';

import {
  buildBillDraftFromParsedExpense,
  type ParsedBillCreationDraft,
  resolveParticipantsToMembers,
} from '../lib/expenseParser';
import type { BillDraft } from '../types';
import { emptyDraft, member } from './helpers/fixtures';
import { expectBillBalanced, sumIncludedCents } from './helpers/invariants';

const members = [member('zs', 0, '张三'), member('ls', 1, '李四'), member('ww', 2, '王五')];

function parsed(overrides: Partial<ParsedBillCreationDraft>): ParsedBillCreationDraft {
  return { title: '火锅', totalAmountText: '100', paidBy: [], sharedBy: [], ...overrides };
}

function build(overrides: Partial<ParsedBillCreationDraft>, draft: BillDraft = emptyDraft(members)) {
  return buildBillDraftFromParsedExpense(draft, parsed(overrides), members);
}

function amounts(entries: BillDraft['payments']) {
  return Object.fromEntries(
    entries.filter((entry) => entry.included).map((entry) => [entry.memberId, entry.amountCents])
  );
}

describe('buildBillDraftFromParsedExpense: amounts', () => {
  it('keeps amounts the model already balanced', () => {
    const draft = build({
      paidBy: [{ name: '张三', amountText: '100' }],
      sharedBy: [
        { name: '张三', amountText: '33.34' },
        { name: '李四', amountText: '33.33' },
        { name: '王五', amountText: '33.33' },
      ],
    });

    expectBillBalanced(draft);
    expect(amounts(draft.shares)).toEqual({ zs: 3334, ls: 3333, ww: 3333 });
    expect(draft.name).toBe('火锅');
  });

  it('splits evenly when the model gives no share amounts', () => {
    const draft = build({
      paidBy: [{ name: '张三', amountText: '100' }],
      sharedBy: [{ name: '张三' }, { name: '李四' }, { name: '王五' }],
    });

    expectBillBalanced(draft);
    expect(amounts(draft.shares)).toEqual({ zs: 3334, ls: 3333, ww: 3333 });
  });

  it('shares with everyone when the model lists nobody', () => {
    const draft = build({ paidBy: [{ name: '李四', amountText: '100' }], sharedBy: [] });

    expectBillBalanced(draft);
    expect(Object.keys(amounts(draft.shares))).toEqual(['zs', 'ls', 'ww']);
  });

  it('fills in the payer the model gave no amount', () => {
    const draft = build({
      paidBy: [{ name: '张三', amountText: '30' }, { name: '李四' }],
      sharedBy: [{ name: '王五' }],
    });

    expectBillBalanced(draft);
    expect(amounts(draft.payments)).toEqual({ zs: 3000, ls: 7000 });
  });

  it('shows payer amounts that miss the total as they are, so saving is blocked', () => {
    // The model said 100 in total but 30 + 50 paid: the bill must not quietly become 30 + 70.
    const draft = build({
      paidBy: [
        { name: '张三', amountText: '30' },
        { name: '李四', amountText: '50' },
      ],
      sharedBy: [{ name: '王五' }],
    });

    expect(amounts(draft.payments)).toEqual({ zs: 3000, ls: 5000 });
    expect(sumIncludedCents(draft.payments)).not.toBe(draft.totalCents);
  });

  it('shows shares that overshoot the total as they are, so saving is blocked', () => {
    const draft = build({
      paidBy: [{ name: '张三', amountText: '100' }],
      sharedBy: [
        { name: '张三', amountText: '60' },
        { name: '李四', amountText: '60' },
      ],
    });

    expect(amounts(draft.shares)).toEqual({ zs: 6000, ls: 6000 });
  });

  it('keeps partial share amounts that overshoot the total instead of trimming them', () => {
    // The model gave 60 + 60 for two people on a 100 bill and left the third without an amount.
    const draft = build({
      paidBy: [{ name: '张三', amountText: '100' }],
      sharedBy: [
        { name: '张三', amountText: '60' },
        { name: '李四', amountText: '60' },
        { name: '王五' },
      ],
    });

    expect(amounts(draft.shares)).toEqual({ zs: 6000, ls: 6000, ww: 0 });
    expect(sumIncludedCents(draft.shares)).toBeGreaterThan(draft.totalCents);
  });
});

describe('buildBillDraftFromParsedExpense: empty data', () => {
  it('keeps the existing name when the model returns none', () => {
    const draft = build(
      { title: '  ', paidBy: [{ name: '张三', amountText: '100' }] },
      { ...emptyDraft(members), name: 'Typed name' }
    );

    expect(draft.name).toBe('Typed name');
  });

  it('includes no payer when the model names none', () => {
    const draft = build({ paidBy: [], sharedBy: [{ name: '张三' }] });

    expect(draft.payments.some((entry) => entry.included)).toBe(false);
  });

  it('leaves everything at zero without a total', () => {
    const draft = build({ totalAmountText: undefined, paidBy: [{ name: '张三' }] });

    expect(draft.totalCents).toBe(0);
    expect(sumIncludedCents(draft.payments)).toBe(0);
  });
});

describe('resolveParticipantsToMembers: names', () => {
  it('matches exact and partial names', () => {
    expect(
      resolveParticipantsToMembers(members, [{ name: '张三' }, { name: '四' }]).map(
        (entry) => entry.memberId
      )
    ).toEqual(['zs', 'ls']);
  });

  it('skips empty names', () => {
    expect(resolveParticipantsToMembers(members, [{ name: '' }, { name: '   ' }])).toEqual([]);
  });

  it('merges a name listed twice instead of giving the second entry to someone else', () => {
    const resolved = resolveParticipantsToMembers(members, [
      { name: '张三', amountText: '30' },
      { name: '张三', amountText: '20' },
    ]);

    expect(resolved).toEqual([{ memberId: 'zs', memberName: '张三', amountText: '50' }]);
  });

  it('does not hand a stranger to a member who only shares a letter', () => {
    const english = [member('mary', 0, 'Mary'), member('bob', 1, 'Bob')];

    expect(resolveParticipantsToMembers(english, [{ name: 'Amy', amountText: '10' }])).toEqual([]);
  });
});
