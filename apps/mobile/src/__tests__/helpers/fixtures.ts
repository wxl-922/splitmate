import type {
  BillDetails,
  BillDraft,
  BillParticipant,
  EditableAllocation,
  Member,
  TransferRecord,
} from '../../types';

export function member(id: string, sortOrder = 0, name = id.toUpperCase()): Member {
  return {
    id,
    groupId: 'group',
    name,
    avatar: '',
    sortOrder,
    createdAt: 0,
    updatedAt: 0,
  };
}

export function editable(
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

export function participant(
  memberId: string,
  amountCents: number,
  options: { included?: boolean; sortOrder?: number; billId?: string } = {}
): BillParticipant {
  return {
    id: `${options.billId ?? 'bill'}-${memberId}-${amountCents}-${options.sortOrder ?? 0}`,
    billId: options.billId ?? 'bill',
    memberId,
    memberName: memberId,
    memberAvatar: '',
    amountCents,
    included: options.included ?? true,
    isManual: true,
    sortOrder: options.sortOrder ?? 0,
  };
}

export function bill(
  id: string,
  totalCents: number,
  payments: Array<[memberId: string, amountCents: number]>,
  shares: Array<[memberId: string, amountCents: number]>,
  billDate = 0
): BillDetails {
  return {
    id,
    groupId: 'group',
    name: id,
    totalCents,
    billDate,
    createdAt: billDate,
    updatedAt: billDate,
    payments: payments.map(([memberId, amountCents], sortOrder) =>
      participant(memberId, amountCents, { sortOrder, billId: id })
    ),
    shares: shares.map(([memberId, amountCents], sortOrder) =>
      participant(memberId, amountCents, { sortOrder, billId: id })
    ),
  };
}

export function transfer(
  fromMemberId: string,
  toMemberId: string,
  amountCents: number
): TransferRecord {
  return {
    id: `${fromMemberId}-${toMemberId}-${amountCents}`,
    groupId: 'group',
    fromMemberId,
    fromMemberName: fromMemberId,
    fromMemberAvatar: '',
    toMemberId,
    toMemberName: toMemberId,
    toMemberAvatar: '',
    amountCents,
    transferredAt: 0,
    createdAt: 0,
  };
}

/** An empty draft for the given members, as buildBillDraft makes for a new bill. */
export function emptyDraft(members: Member[]): BillDraft {
  const entries = members.map((entry) => ({
    ...editable(entry.id, entry.sortOrder, 0, false, false),
    memberName: entry.name,
    amountInput: '',
  }));

  return {
    groupId: 'group',
    name: '',
    totalCents: 0,
    totalInput: '',
    billDate: 0,
    payments: entries,
    shares: entries.map((entry) => ({ ...entry })),
  };
}

export function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0);
}
