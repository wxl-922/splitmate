import { describe, expect, it } from 'vitest';

import type { EditableAllocation } from '../types';
import { rebalanceAllocations, resetAllocationsEven, splitEvenly } from '../lib/split';

function entries(memberIds: string[]) {
  return memberIds.map((memberId, index) => ({
    memberId,
    sortOrder: index,
  }));
}

function editable(
  memberId: string,
  sortOrder: number,
  amountCents = 0,
  isManual = false,
  included = true
): EditableAllocation {
  return {
    memberId,
    memberName: memberId,
    memberAvatar: '',
    sortOrder,
    included,
    isManual,
    amountCents,
    amountInput: (amountCents / 100).toFixed(2),
  };
}

function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0);
}

describe('splitEvenly', () => {
  it('returns no allocations when there are no participants', () => {
    expect(splitEvenly(100, []).size).toBe(0);
  });

  it('keeps zero-dollar splits balanced', () => {
    const allocations = splitEvenly(0, entries(['a', 'b', 'c']));

    expect([...allocations.values()]).toEqual([0, 0, 0]);
    expect(sum([...allocations.values()])).toBe(0);
  });

  it('assigns one cent deterministically to the first participant by sort order', () => {
    const allocations = splitEvenly(1, entries(['a', 'b']));

    expect(allocations.get('a')).toBe(1);
    expect(allocations.get('b')).toBe(0);
    expect(sum([...allocations.values()])).toBe(1);
  });

  it('splits three cents between two people without losing or creating a cent', () => {
    const allocations = splitEvenly(3, entries(['a', 'b']));

    expect([...allocations.values()]).toEqual([2, 1]);
    expect(sum([...allocations.values()])).toBe(3);
  });

  it('splits one hundred dollars between three people with deterministic rounding', () => {
    const allocations = splitEvenly(10000, entries(['a', 'b', 'c']));

    expect([...allocations.values()]).toEqual([3334, 3333, 3333]);
    expect(sum([...allocations.values()])).toBe(10000);
  });
});

describe('rebalanceAllocations', () => {
  it('keeps manual uneven contributions and splits the remainder across auto entries', () => {
    const allocations = rebalanceAllocations(
      [editable('a', 0, 4000, true), editable('b', 1), editable('c', 2)],
      10000
    );

    expect(allocations.map((entry) => entry.amountCents)).toEqual([4000, 3000, 3000]);
    expect(sum(allocations.map((entry) => entry.amountCents))).toBe(10000);
  });

  it('reduces manual overflow instead of allowing paid or shared totals above the bill total', () => {
    const allocations = rebalanceAllocations(
      [editable('a', 0, 8000, true), editable('b', 1, 5000, true), editable('c', 2)],
      10000,
      'b'
    );

    expect(sum(allocations.map((entry) => entry.amountCents))).toBe(10000);
    expect(allocations.find((entry) => entry.memberId === 'b')?.amountCents).toBe(2000);
    expect(allocations.find((entry) => entry.memberId === 'a')?.amountCents).toBe(8000);
    expect(allocations.find((entry) => entry.memberId === 'c')?.amountCents).toBe(0);
  });

  it('allows an all-manual draft to be temporarily unbalanced while editing multiple amounts', () => {
    const startingEntries = [
      editable('a', 0, 1000, true),
      editable('b', 1, 800, true),
      editable('c', 2, 200, true),
    ];
    const afterEditingB = rebalanceAllocations(
      startingEntries.map((entry) =>
        entry.memberId === 'b' ? { ...entry, amountCents: 700 } : entry
      ),
      2000,
      'b',
      { allowManualImbalance: true }
    );
    const afterEditingC = rebalanceAllocations(
      afterEditingB.map((entry) =>
        entry.memberId === 'c' ? { ...entry, amountCents: 300 } : entry
      ),
      2000,
      'c',
      { allowManualImbalance: true }
    );

    expect(afterEditingB.map((entry) => entry.amountCents)).toEqual([1000, 700, 200]);
    expect(sum(afterEditingB.map((entry) => entry.amountCents))).toBe(1900);
    expect(afterEditingC.map((entry) => entry.amountCents)).toEqual([1000, 700, 300]);
    expect(sum(afterEditingC.map((entry) => entry.amountCents))).toBe(2000);
  });

  it('resets all included participants to deterministic equal shares', () => {
    const allocations = resetAllocationsEven(
      [editable('a', 0, 9000, true), editable('b', 1, 1000, true), editable('c', 2, 0, false)],
      10000
    );

    expect(allocations.map((entry) => entry.amountCents)).toEqual([3334, 3333, 3333]);
    expect(allocations.every((entry) => !entry.isManual)).toBe(true);
    expect(sum(allocations.map((entry) => entry.amountCents))).toBe(10000);
  });
});
