import { describe, expect, it } from 'vitest';

import { rebalanceAllocations, resetAllocationsEven, splitEvenly } from '../lib/split';
import type { EditableAllocation } from '../types';
import { editable, sum } from './helpers/fixtures';
import { createRandom } from './helpers/prng';

const RUNS = 400;

function randomEntries(random: ReturnType<typeof createRandom>, count: number) {
  return random.shuffle(
    Array.from({ length: count }, (_, index) => ({ memberId: `m${index}`, sortOrder: index }))
  );
}

function includedSum(entries: EditableAllocation[]) {
  return sum(entries.filter((entry) => entry.included).map((entry) => entry.amountCents));
}

describe('splitEvenly properties', () => {
  it('never loses or creates a cent and keeps shares within one cent', () => {
    const random = createRandom(1);

    for (let run = 0; run < RUNS; run += 1) {
      const total = random.int(0, 10_000_000);
      const entries = randomEntries(random, random.int(1, 20));
      const allocations = splitEvenly(total, entries);
      const values = [...allocations.values()];

      expect(sum(values)).toBe(total);
      expect(Math.max(...values) - Math.min(...values)).toBeLessThanOrEqual(1);
      expect(allocations.size).toBe(entries.length);
    }
  });

  it('gives the extra cents to the earliest members, whatever order they come in', () => {
    const random = createRandom(2);

    for (let run = 0; run < RUNS; run += 1) {
      const total = random.int(0, 100_000);
      const entries = randomEntries(random, random.int(1, 12));
      const shuffled = splitEvenly(total, entries);
      const ordered = splitEvenly(
        total,
        [...entries].sort((left, right) => left.sortOrder - right.sortOrder)
      );

      expect([...shuffled.entries()].sort()).toEqual([...ordered.entries()].sort());

      const bySortOrder = [...entries]
        .sort((left, right) => left.sortOrder - right.sortOrder)
        .map((entry) => shuffled.get(entry.memberId)!);
      expect([...bySortOrder].sort((left, right) => right - left)).toEqual(bySortOrder);
    }
  });

  it('gives nobody a negative share, even for a negative total', () => {
    const allocations = splitEvenly(-1, [
      { memberId: 'a', sortOrder: 0 },
      { memberId: 'b', sortOrder: 1 },
    ]);

    for (const value of allocations.values()) {
      expect(value).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('rebalanceAllocations properties', () => {
  it('never changes a manual amount and splits what is left among the automatic members', () => {
    const random = createRandom(3);

    for (let run = 0; run < RUNS; run += 1) {
      const total = random.int(0, 1_000_000);
      const count = random.int(1, 12);
      const entries = Array.from({ length: count }, (_, index) =>
        editable(
          `m${index}`,
          index,
          random.int(0, total + 5000),
          random.bool(0.4),
          random.bool(0.8)
        )
      );
      const result = rebalanceAllocations(entries, total);
      const manual = entries.filter((entry) => entry.included && entry.isManual);
      const auto = result.filter((entry) => entry.included && !entry.isManual);
      const manualTotal = sum(manual.map((entry) => entry.amountCents));

      for (const entry of manual) {
        expect(result.find((next) => next.memberId === entry.memberId)?.amountCents).toBe(
          entry.amountCents
        );
      }

      expect(sum(auto.map((entry) => entry.amountCents))).toBe(
        auto.length > 0 ? Math.max(0, total - manualTotal) : 0
      );

      if (auto.length > 0 && manualTotal <= total) {
        expect(includedSum(result)).toBe(total);
      }

      for (const entry of result) {
        expect(entry.amountCents).toBeGreaterThanOrEqual(0);

        if (!entry.included) {
          expect(entry.amountCents).toBe(0);
          expect(entry.isManual).toBe(false);
        }
      }
    }
  });

  it('never trims manual amounts that exceed the total', () => {
    const result = rebalanceAllocations(
      [
        editable('a', 0, 5000, true),
        editable('b', 1, 5000, true),
        editable('c', 2, 5000, true),
        editable('d', 3),
      ],
      12000
    );

    expect(result.map((entry) => entry.amountCents)).toEqual([5000, 5000, 5000, 0]);
  });

  it('handles a single member', () => {
    expect(rebalanceAllocations([editable('a', 0, 123, true)], 999)[0].amountCents).toBe(123);
    expect(rebalanceAllocations([editable('a', 0)], 999)[0].amountCents).toBe(999);
  });

  it('leaves everyone at zero when nobody is included', () => {
    const result = rebalanceAllocations(
      [editable('a', 0, 500, true, false), editable('b', 1, 300, false, false)],
      1000
    );

    expect(result.map((entry) => entry.amountCents)).toEqual([0, 0]);
  });

  it('keeps manual amounts on a zero total', () => {
    const result = rebalanceAllocations(
      [editable('a', 0, 500, true), editable('b', 1, 300, true)],
      0
    );

    expect(result.map((entry) => entry.amountCents)).toEqual([500, 300]);
  });

  it('leaves auto members at zero when manual amounts use up the total exactly', () => {
    const result = rebalanceAllocations(
      [editable('a', 0, 600, true), editable('b', 1, 400, true), editable('c', 2)],
      1000
    );

    expect(result.map((entry) => entry.amountCents)).toEqual([600, 400, 0]);
  });

  it('does not put the difference on anyone when every member is manual', () => {
    const result = rebalanceAllocations(
      [editable('a', 0, 300, true), editable('b', 1, 300, true), editable('c', 2, 300, true)],
      1000
    );

    expect(result.map((entry) => entry.amountCents)).toEqual([300, 300, 300]);
  });

  it('resets to even shares from any starting point', () => {
    const random = createRandom(4);

    for (let run = 0; run < RUNS; run += 1) {
      const total = random.int(0, 1_000_000);
      const count = random.int(1, 10);
      const entries = Array.from({ length: count }, (_, index) =>
        editable(`m${index}`, index, random.int(0, total), random.bool(), true)
      );
      const values = resetAllocationsEven(entries, total).map((entry) => entry.amountCents);

      expect(sum(values)).toBe(total);
      expect(Math.max(...values) - Math.min(...values)).toBeLessThanOrEqual(1);
    }
  });
});

describe('rebalanceAllocations keeps manual amounts', () => {
  it('leaves manual amounts over the total alone and gives auto members nothing', () => {
    const result = rebalanceAllocations(
      [editable('a', 0, 8000, true), editable('b', 1, 5000, true), editable('c', 2)],
      10000
    );

    expect(result.map((entry) => entry.amountCents)).toEqual([8000, 5000, 0]);
  });

  it('still fills auto members from what the manual amounts leave', () => {
    const result = rebalanceAllocations(
      [editable('a', 0, 4000, true), editable('b', 1), editable('c', 2)],
      10001
    );

    expect(result.map((entry) => entry.amountCents)).toEqual([4000, 3001, 3000]);
  });

  it('leaves an all-manual list that misses the total as it is', () => {
    const result = rebalanceAllocations(
      [editable('a', 0, 3000, true), editable('b', 1, 5000, true)],
      10000
    );

    expect(result.map((entry) => entry.amountCents)).toEqual([3000, 5000]);
  });
});

describe('typing an amount in the bill editor', () => {
  it('keeps an amount over the total when the others are still split automatically', () => {
    // New bill of 100.00 split three ways, then A types 150.00 (the call updateAllocationAmount makes).
    const even = resetAllocationsEven([editable('a', 0), editable('b', 1), editable('c', 2)], 10000);
    const typed = rebalanceAllocations(
      even.map((entry) =>
        entry.memberId === 'a' ? { ...entry, isManual: true, amountCents: 15000 } : entry
      ),
      10000
    );

    expect(typed.map((entry) => entry.amountCents)).toEqual([15000, 0, 0]);
    expect(includedSum(typed) - 10000).toBe(5000);
  });

  it('still splits what is left among the others when the typed amount fits', () => {
    const even = resetAllocationsEven([editable('a', 0), editable('b', 1), editable('c', 2)], 10000);
    const typed = rebalanceAllocations(
      even.map((entry) =>
        entry.memberId === 'a' ? { ...entry, isManual: true, amountCents: 4000 } : entry
      ),
      10000
    );

    expect(typed.map((entry) => entry.amountCents)).toEqual([4000, 3000, 3000]);
  });
});

describe('changing the bill total in the editor', () => {
  it('keeps a typed amount when the total drops below it', () => {
    // A typed 80.00 on a 100.00 bill, B and C split the rest; then the total becomes 50.00.
    const entries = [editable('a', 0, 8000, true), editable('b', 1, 1000), editable('c', 2, 1000)];
    const result = rebalanceAllocations(entries, 5000);

    expect(result.map((entry) => entry.amountCents)).toEqual([8000, 0, 0]);
  });

  it('does not move the difference onto the last member when everyone was typed', () => {
    const entries = [editable('a', 0, 5000, true), editable('b', 1, 5000, true)];
    const result = rebalanceAllocations(entries, 12000);

    expect(result.map((entry) => entry.amountCents)).toEqual([5000, 5000]);
  });

  it('re-splits automatic members across the new total', () => {
    const entries = [editable('a', 0, 3000, true), editable('b', 1), editable('c', 2)];
    const result = rebalanceAllocations(entries, 9001);

    expect(result.map((entry) => entry.amountCents)).toEqual([3000, 3001, 3000]);
  });

  it('still splits a bill nobody typed into evenly', () => {
    const entries = [editable('a', 0), editable('b', 1), editable('c', 2)];
    const result = rebalanceAllocations(entries, 10000);

    expect(result.map((entry) => entry.amountCents)).toEqual([3334, 3333, 3333]);
  });
});

describe('adding or removing a member in the editor', () => {
  it('adds a member without trimming typed amounts that already exceed the total', () => {
    // A and B typed 60.00 each on a 100.00 bill; C is then added as an automatic member.
    const entries = [
      editable('a', 0, 6000, true),
      editable('b', 1, 6000, true),
      editable('c', 2, 0, false, true),
    ];
    const result = rebalanceAllocations(entries, 10000);

    expect(result.map((entry) => entry.amountCents)).toEqual([6000, 6000, 0]);
  });

  it('gives an added member a share of what the typed amounts leave', () => {
    const entries = [editable('a', 0, 4000, true), editable('b', 1), editable('c', 2)];
    const result = rebalanceAllocations(entries, 10000);

    expect(result.map((entry) => entry.amountCents)).toEqual([4000, 3000, 3000]);
  });

  it('removes a typed member without moving their amount onto someone else', () => {
    const entries = [
      editable('a', 0, 5000, true),
      editable('b', 1, 3000, true),
      editable('c', 2, 2000, true, false),
    ];
    const result = rebalanceAllocations(entries, 10000);

    expect(result.map((entry) => entry.amountCents)).toEqual([5000, 3000, 0]);
  });

  it('re-splits among the automatic members who remain', () => {
    const entries = [editable('a', 0, 4000, true), editable('b', 1), editable('c', 2, 0, false, false)];
    const result = rebalanceAllocations(entries, 10000);

    expect(result.map((entry) => entry.amountCents)).toEqual([4000, 6000, 0]);
  });
});
