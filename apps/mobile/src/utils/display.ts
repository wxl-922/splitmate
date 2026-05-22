import type { EditableAllocation } from '../types';

export function sumIncluded(entries: EditableAllocation[]) {
  return entries.reduce((total, entry) => total + (entry.included ? entry.amountCents : 0), 0);
}
