import { formatCents } from '../lib/money';
import type { BillDetails, EditableAllocation } from '../types';

export function sumIncluded(entries: EditableAllocation[]) {
  return entries.reduce((total, entry) => total + (entry.included ? entry.amountCents : 0), 0);
}

export function formatParticipants(entries: BillDetails['payments']) {
  return entries
    .filter((entry) => entry.included && entry.amountCents > 0)
    .map((entry) => `${entry.memberAvatar} ${entry.memberName} ${formatCents(entry.amountCents)}`)
    .join('  •  ');
}
