import type { BillDetails } from '../types';

const VISIBLE_PAYERS = 2;

/** Who paid, limited to what fits next to a bill: "🐶🐼 +2" when four people chipped in. */
export function summarizePayers(bill: Pick<BillDetails, 'payments'>) {
  const payers = bill.payments.filter((payment) => payment.included);

  return {
    visiblePayers: payers.slice(0, VISIBLE_PAYERS),
    hiddenCount: Math.max(0, payers.length - VISIBLE_PAYERS),
  };
}
