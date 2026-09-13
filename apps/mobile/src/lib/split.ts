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

  const baseAmount = Math.floor(totalCents / count);
  let remainder = totalCents % count;

  for (const entry of sortedEntries) {
    const extraCent = remainder > 0 ? 1 : 0;
    allocations.set(entry.memberId, baseAmount + extraCent);
    remainder -= extraCent;
  }

  return allocations;
}

function reduceOverflow(
  candidates: EditableAllocation[],
  overflow: number,
  preferredMemberId?: string
) {
  const orderedCandidates = [
    ...candidates.filter((entry) => entry.memberId === preferredMemberId),
    ...sortByOrder(candidates.filter((entry) => entry.memberId !== preferredMemberId)).reverse(),
  ];

  let remainingOverflow = overflow;

  for (const entry of orderedCandidates) {
    if (remainingOverflow <= 0) {
      break;
    }

    const reduction = Math.min(entry.amountCents, remainingOverflow);
    entry.amountCents -= reduction;
    remainingOverflow -= reduction;
  }
}

export function rebalanceAllocations(
  entries: EditableAllocation[],
  totalCents: number,
  preferredMemberId?: string,
  options: { allowManualImbalance?: boolean } = {}
) {
  const nextEntries = entries.map((entry) => ({
    ...entry,
    amountCents: entry.included ? Math.max(0, entry.amountCents) : 0,
    isManual: entry.included ? entry.isManual : false,
  }));

  const includedEntries = sortByOrder(nextEntries.filter((entry) => entry.included));

  if (includedEntries.length === 0) {
    return nextEntries;
  }

  const manualEntries = includedEntries.filter((entry) => entry.isManual);
  const autoEntries = includedEntries.filter((entry) => !entry.isManual);

  if (autoEntries.length > 0) {
    const manualTotal = sumAmounts(manualEntries);

    if (manualTotal > totalCents) {
      reduceOverflow(manualEntries, manualTotal - totalCents, preferredMemberId);
    }

    const nextManualTotal = sumAmounts(manualEntries);
    const evenAllocations = splitEvenly(
      Math.max(0, totalCents - nextManualTotal),
      autoEntries.map((entry) => ({
        memberId: entry.memberId,
        sortOrder: entry.sortOrder,
      }))
    );

    for (const entry of autoEntries) {
      entry.amountCents = evenAllocations.get(entry.memberId) ?? 0;
    }

    return nextEntries;
  }

  if (options.allowManualImbalance) {
    return nextEntries;
  }

  const targetEntry =
    includedEntries.find((entry) => entry.memberId === preferredMemberId) ??
    includedEntries[includedEntries.length - 1];
  const otherEntries = includedEntries.filter((entry) => entry.memberId !== targetEntry.memberId);
  const otherTotal = sumAmounts(otherEntries);

  if (otherTotal > totalCents) {
    reduceOverflow(otherEntries, otherTotal - totalCents);
  }

  const nextOtherTotal = sumAmounts(otherEntries);
  targetEntry.amountCents = Math.max(0, totalCents - nextOtherTotal);

  return nextEntries;
}

export function resetAllocationsEven(entries: EditableAllocation[], totalCents: number) {
  const nextEntries = entries.map((entry) => ({
    ...entry,
    isManual: false,
  }));

  return rebalanceAllocations(nextEntries, totalCents);
}
