export type Group = {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
};

export type GroupSummary = Group & {
  memberCount: number;
  billCount: number;
  totalCents: number;
  pendingTransferCount: number;
};

/** What every kind of member has in common. */
export type Person = {
  id: string;
  name: string;
  avatar: string;
};

export type Member = {
  id: string;
  groupId: string;
  name: string;
  avatar: string;
  sortOrder: number;
  createdAt: number;
  updatedAt: number;
};

export type Bill = {
  id: string;
  groupId: string;
  name: string;
  totalCents: number;
  billDate: number;
  createdAt: number;
  updatedAt: number;
};

export type Allocation = {
  id: string;
  billId: string;
  memberId: string;
  amountCents: number;
  included: boolean;
  isManual: boolean;
  sortOrder: number;
};

export type BillParticipant = Allocation & {
  memberName: string;
  memberAvatar: string;
};

export type BillDetails = Bill & {
  payments: BillParticipant[];
  shares: BillParticipant[];
};

export type EditableAllocation = {
  memberId: string;
  memberName: string;
  memberAvatar: string;
  sortOrder: number;
  included: boolean;
  isManual: boolean;
  amountCents: number;
  amountInput: string;
};

export type BillDraft = {
  billId?: string;
  groupId: string;
  name: string;
  totalCents: number;
  totalInput: string;
  billDate: number;
  payments: EditableAllocation[];
  shares: EditableAllocation[];
};

export type MemberBalance = {
  memberId: string;
  memberName: string;
  memberAvatar: string;
  paidCents: number;
  owedCents: number;
  netCents: number;
};

export type SettlementTransfer = {
  fromMemberId: string;
  fromMemberName: string;
  fromMemberAvatar: string;
  toMemberId: string;
  toMemberName: string;
  toMemberAvatar: string;
  amountCents: number;
};

export type TransferRecord = {
  id: string;
  groupId: string;
  fromMemberId: string;
  fromMemberName: string;
  fromMemberAvatar: string;
  toMemberId: string;
  toMemberName: string;
  toMemberAvatar: string;
  amountCents: number;
  transferredAt: number;
  createdAt: number;
};

export type GroupDetail = {
  group: Group;
  members: Member[];
  bills: BillDetails[];
  recordedTransfers: TransferRecord[];
  balances: MemberBalance[];
  transfers: SettlementTransfer[];
};

export type SavedGroup = {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
};

export type SavedGroupSummary = SavedGroup & {
  members: SavedGroupMember[];
};

export type SavedGroupMember = {
  id: string;
  savedGroupId: string;
  name: string;
  avatar: string;
  sortOrder: number;
  createdAt: number;
  updatedAt: number;
};

export type SavedGroupDetail = {
  group: SavedGroup;
  members: SavedGroupMember[];
};
