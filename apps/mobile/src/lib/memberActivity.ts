import type { BillDetails } from '../types';

export type MemberBillActivity = {
  bill: BillDetails;
  paidCents: number;
  spentCents: number;
};

export function buildMemberBillActivity(bills: BillDetails[], memberId: string) {
  return bills
    .map<MemberBillActivity | null>((bill) => {
      const payment = bill.payments.find(
        (entry) => entry.memberId === memberId && entry.included
      );
      const share = bill.shares.find(
        (entry) => entry.memberId === memberId && entry.included
      );

      if (!payment && !share) {
        return null;
      }

      return {
        bill,
        paidCents: payment?.amountCents ?? 0,
        spentCents: share?.amountCents ?? 0,
      };
    })
    .filter((activity): activity is MemberBillActivity => activity !== null)
    .sort((a, b) => b.bill.billDate - a.bill.billDate || b.bill.createdAt - a.bill.createdAt);
}
