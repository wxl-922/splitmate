export type RootStackParamList = {
  Groups: undefined;
  CreateBillGroup: undefined;
  Settings: undefined;
  SavedGroups: undefined;
  CreateSavedGroup: undefined;
  SavedGroupDetail: { savedGroupId: string; savedGroupName: string };
  SavedGroupSettings: { savedGroupId: string; savedGroupName: string };
  GroupDetail: { groupId: string };
  BillGroupSettings: { groupId: string };
  Members: { groupId: string };
  MemberDetail: { groupId: string; memberId: string; memberName: string };
  Bills: { groupId: string };
  Transfers: {
    groupId: string;
    fromMemberId?: string;
    toMemberId?: string;
    amountCents?: number;
  };
  AiBillCreation: { groupId: string };
  AiSettings: undefined;
  BillEditor: {
    groupId: string;
    billId?: string;
    returnTo: 'group' | 'bills' | 'member';
    memberId?: string;
    memberName?: string;
  };
};

export type RootTabParamList = {
  BillsTab: undefined;
  GroupsTab: undefined;
  SettingsTab: undefined;
};
