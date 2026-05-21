export type RootStackParamList = {
  Groups: undefined;
  GroupDetail: { groupId: string };
  Members: { groupId: string };
  Bills: { groupId: string };
  AiBillCreation: { groupId: string };
  BillEditor: { groupId: string; billId?: string; returnTo: 'group' | 'bills' };
};
