import type { EditableAllocation } from '../types';

function sortByOrder<T extends { sortOrder: number }>(entries: T[]) {
  return [...entries].sort((left, right) => left.sortOrder - right.sortOrder);
}

function sumAmounts(entries: Array<{ amountCents: number }>) {
  return entries.reduce((total, entry) => total + entry.amountCents, 0);
}

export function splitEvenly(
  totalCents: number,
  entries: Array<{ memberId: string; sortOrder: number }>
) {
  const sortedEntries = sortByOrder(entries);
  const count = sortedEntries.length;
  const allocations = new Map<string, number>();

  if (count === 0) {
    return allocations;
  }

  // A negative total has nothing to share out; bills that small are refused before saving anyway.
  const shareableCents = Math.max(0, totalCents);
  const baseAmount = Math.floor(shareableCents / count);
  let remainder = shareableCents % count;

  for (const entry of sortedEntries) {
    const extraCent = remainder > 0 ? 1 : 0;
    allocations.set(entry.memberId, baseAmount + extraCent);
    remainder -= extraCent;
  }

  return allocations;
}

/**
 * Fills in the automatic members: they share whatever the manual amounts leave of the total, or get
 * nothing when the manual amounts use it up. Manual amounts (typed by someone, or given by the AI) are
 * never changed, even when they miss or exceed the total: the editor shows the difference and will
 * not save, instead of quietly changing someone's amount. Excluded members hold nothing.
 */
export function rebalanceAllocations(entries: EditableAllocation[], totalCents: number) {
  const nextEntries = entries.map((entry) => ({
    ...entry,
    amountCents: entry.included ? Math.max(0, entry.amountCents) : 0,
    isManual: entry.included ? entry.isManual : false,
  }));
  const includedEntries = nextEntries.filter((entry) => entry.included);
  const manualTotal = sumAmounts(includedEntries.filter((entry) => entry.isManual));
  const autoEntries = includedEntries.filter((entry) => !entry.isManual);
  const evenAllocations = splitEvenly(Math.max(0, totalCents - manualTotal), autoEntries);

  for (const entry of autoEntries) {
    entry.amountCents = evenAllocations.get(entry.memberId) ?? 0;
  }

  return nextEntries;
}

export function resetAllocationsEven(entries: EditableAllocation[], totalCents: number) {
  const nextEntries = entries.map((entry) => ({
    ...entry,
    isManual: false,
  }));

  return rebalanceAllocations(nextEntries, totalCents);
}
