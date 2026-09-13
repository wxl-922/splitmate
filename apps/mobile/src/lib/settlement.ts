import type {
  BillDetails,
  Member,
  MemberBalance,
  SettlementTransfer,
  TransferRecord,
} from '../types';

function sumIncludedAmount(
  items: Array<{ memberId: string; amountCents: number; included: boolean }>,
  memberId: string
) {
  return items.reduce((total, item) => {
    if (!item.included || item.memberId !== memberId) {
      return total;
    }

    return total + item.amountCents;
  }, 0);
}

export function buildMemberBalances(
  members: Member[],
  bills: BillDetails[],
  recordedTransfers: TransferRecord[] = []
): MemberBalance[] {
  return members.map((member) => {
    const paidCents = bills.reduce(
      (total, bill) => total + sumIncludedAmount(bill.payments, member.id),
      0
    );
    const owedCents = bills.reduce(
      (total, bill) => total + sumIncludedAmount(bill.shares, member.id),
      0
    );
    const sentCents = recordedTransfers.reduce(
      (total, transfer) =>
        transfer.fromMemberId === member.id ? total + transfer.amountCents : total,
      0
    );
    const receivedCents = recordedTransfers.reduce(
      (total, transfer) =>
        transfer.toMemberId === member.id ? total + transfer.amountCents : total,
      0
    );

    return {
      memberId: member.id,
      memberName: member.name,
      memberAvatar: member.avatar,
      paidCents,
      owedCents,
      netCents: paidCents - owedCents + sentCents - receivedCents,
    };
  });
}

export function minimizeTransfers(balances: MemberBalance[]): SettlementTransfer[] {
  const debtors = balances
    .filter((balance) => balance.netCents < 0)
    .map((balance) => ({
      ...balance,
      remainingCents: Math.abs(balance.netCents),
    }))
    .sort((left, right) => right.remainingCents - left.remainingCents);
  const creditors = balances
    .filter((balance) => balance.netCents > 0)
    .map((balance) => ({
      ...balance,
      remainingCents: balance.netCents,
    }))
    .sort((left, right) => right.remainingCents - left.remainingCents);

  const transfers: SettlementTransfer[] = [];
  let debtorIndex = 0;
  let creditorIndex = 0;

  while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
    const debtor = debtors[debtorIndex];
    const creditor = creditors[creditorIndex];
    const amountCents = Math.min(debtor.remainingCents, creditor.remainingCents);

    transfers.push({
      fromMemberId: debtor.memberId,
      fromMemberName: debtor.memberName,
      fromMemberAvatar: debtor.memberAvatar,
      toMemberId: creditor.memberId,
      toMemberName: creditor.memberName,
      toMemberAvatar: creditor.memberAvatar,
      amountCents,
    });

    debtor.remainingCents -= amountCents;
    creditor.remainingCents -= amountCents;

    if (debtor.remainingCents === 0) {
      debtorIndex += 1;
    }

    if (creditor.remainingCents === 0) {
      creditorIndex += 1;
    }
  }

  return transfers;
}
