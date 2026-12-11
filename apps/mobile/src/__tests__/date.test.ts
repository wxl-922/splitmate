import { describe, expect, it } from 'vitest';

import { buildMonthGrid, isSameDay, toNoon } from '../lib/date';

describe('buildMonthGrid', () => {
  it('puts the first day under its weekday', () => {
    // December 1st 2026 is a Tuesday.
    expect(buildMonthGrid(2026, 11).slice(0, 4)).toEqual([null, null, 1, 2]);
    // February 1st 2026 is a Sunday.
    expect(buildMonthGrid(2026, 1)[0]).toBe(1);
  });

  it('knows how many days each month has', () => {
    expect(buildMonthGrid(2026, 11).at(-1)).toBe(31);
    expect(buildMonthGrid(2026, 1).at(-1)).toBe(28);
    expect(buildMonthGrid(2028, 1).at(-1)).toBe(29);
  });

  it('never needs more than six weeks', () => {
    for (let month = 0; month < 120; month += 1) {
      expect(buildMonthGrid(2026, month).length).toBeLessThanOrEqual(42);
    }
  });
});

describe('isSameDay', () => {
  it('ignores the time of day', () => {
    expect(isSameDay(new Date(2026, 11, 10, 0, 1).getTime(), toNoon(2026, 11, 10))).toBe(true);
    expect(isSameDay(new Date(2026, 11, 9, 23, 59).getTime(), toNoon(2026, 11, 10))).toBe(false);
  });
});
