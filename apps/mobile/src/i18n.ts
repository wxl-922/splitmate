export type AppLanguage = 'en' | 'zh';

export type AppCopy = {
  appTitle: string;
  members: string;
  bills: string;
  newBill: string;
  createGroup: string;
  createGroupAction: string;
  yourGroups: string;
  groupNamePlaceholder: string;
  nothingYet: string;
  groupCardMeta: (memberCount: number, billCount: number) => string;
  tracked: string;
  settleUp: string;
  transferCount: (count: number) => string;
  allSettled: string;
  senderLabel: string;
  receiverLabel: string;
  transferSummary: (
    fromAvatar: string,
    fromName: string,
    toAvatar: string,
    toName: string
  ) => string;
  receivesAmount: (amount: string) => string;
  sendsAmount: (amount: string) => string;
  groupSettings: string;
  saveGroupName: string;
  deleteGroup: string;
  membersSectionTitle: string;
  memberNamePlaceholder: string;
  addMember: string;
  saveMember: string;
  cancel: string;
  noMembersYet: string;
  billsSectionTitle: string;
  newBillAction: string;
  chooseBillCreationTitle: string;
  createManually: string;
  createWithAi: string;
  searchBillsPlaceholder: string;
  aiBillCreationTitle: string;
  aiBillCreationPlaceholder: string;
  aiBillCreationAction: string;
  aiBillCreationResultTitle: string;
  aiBillCreationUseDraftAction: string;
  aiBillCreationPaidByLabel: string;
  aiBillCreationSharedByLabel: string;
  aiBillCreationSharedByDefaultAll: string;
  aiBillCreationDateLabel: string;
  aiBillCreationEmptyPrompt: string;
  noBillsYet: string;
  noMatchingBills: string;
  billBasics: string;
  nameField: string;
  billNamePlaceholder: string;
  totalField: string;
  dateField: string;
  whoPaid: string;
  whoShares: string;
  readyToSave: string;
  paymentsTotal: string;
  sharesTotal: string;
  saveBill: string;
  createBill: string;
  billSettings: string;
  deleteBill: string;
  resetEven: string;
  currentTotal: string;
  addPeopleToSection: string;
  noOneSelected: string;
  manual: string;
  auto: string;
  loadingTitle: string;
  validationBillNameRequired: string;
  validationTotalRequired: string;
  validationDateRequired: string;
  validationParticipantsRequired: string;
  validationPaymentsMismatch: string;
  validationSharesMismatch: string;
  alertGroupNameNeededTitle: string;
  alertGroupNameCreateBody: string;
  alertGroupNameSaveBody: string;
  alertDuplicateGroupNameTitle: string;
  alertDuplicateGroupNameBody: string;
  alertMemberNameNeededTitle: string;
  alertMemberNameNeededBody: string;
  alertDuplicateMemberNameTitle: string;
  alertDuplicateMemberNameBody: string;
  alertAddMembersFirstTitle: string;
  alertAddMembersFirstBody: string;
  alertBillNotFoundTitle: string;
  alertBillNotFoundBody: string;
  alertBillNotReadyTitle: string;
  alertDeleteBillTitle: string;
  alertDeleteBillBody: string;
  alertDeleteGroupTitle: string;
  alertDeleteGroupBody: (groupName: string) => string;
  alertMemberCannotBeRemovedTitle: string;
  alertMemberCannotBeRemovedBody: (memberName: string) => string;
  alertRemoveMemberTitle: string;
  alertRemoveMemberBody: (memberName: string) => string;
  actionDelete: string;
  actionCancel: string;
  actionRemove: string;
  languageToggleLabel: string;
};

const translations: Record<AppLanguage, AppCopy> = {
  en: {
    appTitle: 'Splitmate',
    members: 'Members',
    bills: 'Bills',
    newBill: 'New bill',
    createGroup: 'Create a group',
    createGroupAction: 'Create group',
    yourGroups: 'Your groups',
    groupNamePlaceholder: 'Group name',
    nothingYet: 'Nothing yet',
    groupCardMeta: (memberCount, billCount) => `${memberCount} members • ${billCount} bills`,
    tracked: 'Tracked',
    settleUp: 'Settle up',
    transferCount: (count) => `${count} transfers`,
    allSettled: 'All settled',
    senderLabel: 'Sender',
    receiverLabel: 'Receiver',
    transferSummary: (fromAvatar, fromName, toAvatar, toName) =>
      `${fromAvatar} ${fromName} sends ${toAvatar} ${toName}`,
    receivesAmount: (amount) => `Receives ${amount}`,
    sendsAmount: (amount) => `Sends ${amount}`,
    groupSettings: 'Group settings',
    saveGroupName: 'Save group name',
    deleteGroup: 'Delete group',
    membersSectionTitle: 'Members',
    memberNamePlaceholder: 'Member name',
    addMember: 'Add member',
    saveMember: 'Save member',
    cancel: 'Cancel',
    noMembersYet: 'No members yet',
    billsSectionTitle: 'Bills',
    newBillAction: 'New bill',
    chooseBillCreationTitle: 'Create bill',
    createManually: 'Manual',
    createWithAi: 'AI',
    searchBillsPlaceholder: 'Search bills',
    aiBillCreationTitle: 'Create from description',
    aiBillCreationPlaceholder:
      'Example: Yesterday Zhang San and Li Si had hot pot, Zhang San paid 180',
    aiBillCreationAction: 'Create draft',
    aiBillCreationResultTitle: 'Review draft',
    aiBillCreationUseDraftAction: 'Use draft',
    aiBillCreationPaidByLabel: 'Paid by',
    aiBillCreationSharedByLabel: 'Shared by',
    aiBillCreationSharedByDefaultAll: 'All current members',
    aiBillCreationDateLabel: 'Date',
    aiBillCreationEmptyPrompt: 'Enter an expense description first.',
    noBillsYet: 'No bills yet',
    noMatchingBills: 'No matching bills',
    billBasics: 'Bill basics',
    nameField: 'Name',
    billNamePlaceholder: 'Bill name',
    totalField: 'Total',
    dateField: 'Date',
    whoPaid: 'Who paid',
    whoShares: 'Who shares',
    readyToSave: 'Ready to save?',
    paymentsTotal: 'Payments total',
    sharesTotal: 'Shares total',
    saveBill: 'Save bill',
    createBill: 'Create bill',
    billSettings: 'Bill settings',
    deleteBill: 'Delete bill',
    resetEven: 'Reset even',
    currentTotal: 'Current total',
    addPeopleToSection: 'Add people to this section',
    noOneSelected: 'No one selected',
    manual: 'Manual',
    auto: 'Auto',
    loadingTitle: 'Preparing Splitmate...',
    validationBillNameRequired: 'Bill name is required.',
    validationTotalRequired: 'Total amount must be greater than zero.',
    validationDateRequired: 'Bill date must include a valid year, month, and day.',
    validationParticipantsRequired: 'Bills need at least one payer and one participant.',
    validationPaymentsMismatch: 'Payer amounts must add up to the total bill.',
    validationSharesMismatch: 'Participant shares must add up to the total bill.',
    alertGroupNameNeededTitle: 'Group name needed',
    alertGroupNameCreateBody: 'Give the group a name before creating it.',
    alertGroupNameSaveBody: 'Give the group a name before saving it.',
    alertDuplicateGroupNameTitle: 'Duplicate group name',
    alertDuplicateGroupNameBody: 'A group with this name already exists. Please choose a different name.',
    alertMemberNameNeededTitle: 'Member name needed',
    alertMemberNameNeededBody: 'Add a name so this person can appear in bills.',
    alertDuplicateMemberNameTitle: 'Duplicate member name',
    alertDuplicateMemberNameBody: 'This group already has a member with that username. Please choose a different name.',
    alertAddMembersFirstTitle: 'Add members first',
    alertAddMembersFirstBody: 'Bills need at least one group member.',
    alertBillNotFoundTitle: 'Bill not found',
    alertBillNotFoundBody: 'That bill could not be loaded.',
    alertBillNotReadyTitle: 'Bill not ready',
    alertDeleteBillTitle: 'Delete this bill?',
    alertDeleteBillBody: 'This removes the bill and its splits from the group.',
    alertDeleteGroupTitle: 'Delete this group?',
    alertDeleteGroupBody: (groupName) =>
      `This will permanently remove ${groupName}, its members, and every bill in it.`,
    alertMemberCannotBeRemovedTitle: 'Member cannot be removed',
    alertMemberCannotBeRemovedBody: (memberName) =>
      `${memberName} is still included in at least one bill. Remove them from those bills first.`,
    alertRemoveMemberTitle: 'Remove this member?',
    alertRemoveMemberBody: (memberName) => `${memberName} will be removed from the group.`,
    actionDelete: 'Delete',
    actionCancel: 'Cancel',
    actionRemove: 'Remove',
    languageToggleLabel: '中文',
  },
  zh: {
    appTitle: 'Splitmate',
    members: '成员',
    bills: '账单',
    newBill: '新建账单',
    createGroup: '创建群组',
    createGroupAction: '创建群组',
    yourGroups: '你的群组',
    groupNamePlaceholder: '群组名称',
    nothingYet: '还没有内容',
    groupCardMeta: (memberCount, billCount) => `${memberCount} 位成员 • ${billCount} 笔账单`,
    tracked: '已记录',
    settleUp: '结算',
    transferCount: (count) => `${count} 笔转账`,
    allSettled: '已全部结清',
    senderLabel: '付款方',
    receiverLabel: '收款方',
    transferSummary: (fromAvatar, fromName, toAvatar, toName) =>
      `${fromAvatar} ${fromName} 向 ${toAvatar} ${toName} 支付`,
    receivesAmount: (amount) => `应收 ${amount}`,
    sendsAmount: (amount) => `应付 ${amount}`,
    groupSettings: '群组设置',
    saveGroupName: '保存群组名称',
    deleteGroup: '删除群组',
    membersSectionTitle: '成员',
    memberNamePlaceholder: '成员名称',
    addMember: '添加成员',
    saveMember: '保存成员',
    cancel: '取消',
    noMembersYet: '还没有成员',
    billsSectionTitle: '账单',
    newBillAction: '新建账单',
    chooseBillCreationTitle: '创建账单',
    createManually: '手动',
    createWithAi: 'AI',
    searchBillsPlaceholder: '搜索账单',
    aiBillCreationTitle: '根据描述创建账单',
    aiBillCreationPlaceholder: '例如：昨天张三和李四吃火锅，张三付了180',
    aiBillCreationAction: '生成草稿',
    aiBillCreationResultTitle: '检查账单草稿',
    aiBillCreationUseDraftAction: '使用草稿',
    aiBillCreationPaidByLabel: '付款人',
    aiBillCreationSharedByLabel: '分摊人',
    aiBillCreationSharedByDefaultAll: '全部当前成员',
    aiBillCreationDateLabel: '日期',
    aiBillCreationEmptyPrompt: '请先输入一段费用描述。',
    noBillsYet: '还没有账单',
    noMatchingBills: '没有匹配的账单',
    billBasics: '账单信息',
    nameField: '名称',
    billNamePlaceholder: '账单名称',
    totalField: '总额',
    dateField: '日期',
    whoPaid: '谁付款了',
    whoShares: '谁参与分摊',
    readyToSave: '准备保存？',
    paymentsTotal: '付款总额',
    sharesTotal: '分摊总额',
    saveBill: '保存账单',
    createBill: '创建账单',
    billSettings: '账单设置',
    deleteBill: '删除账单',
    resetEven: '恢复均分',
    currentTotal: '当前总额',
    addPeopleToSection: '添加到此部分的成员',
    noOneSelected: '尚未选择任何人',
    manual: '手动',
    auto: '自动',
    loadingTitle: '正在准备 Splitmate...',
    validationBillNameRequired: '账单名称不能为空。',
    validationTotalRequired: '总额必须大于 0。',
    validationDateRequired: '账单日期必须包含有效的年、月、日。',
    validationParticipantsRequired: '账单至少需要一位付款人和一位参与人。',
    validationPaymentsMismatch: '付款总额必须与账单总额完全一致。',
    validationSharesMismatch: '分摊总额必须与账单总额完全一致。',
    alertGroupNameNeededTitle: '需要群组名称',
    alertGroupNameCreateBody: '请先输入群组名称再创建。',
    alertGroupNameSaveBody: '请先输入群组名称再保存。',
    alertDuplicateGroupNameTitle: '群组名称重复',
    alertDuplicateGroupNameBody: '已经存在同名群组，请换一个名称。',
    alertMemberNameNeededTitle: '需要成员名称',
    alertMemberNameNeededBody: '请输入名称，这样此成员才能出现在账单中。',
    alertDuplicateMemberNameTitle: '成员名称重复',
    alertDuplicateMemberNameBody: '这个群组里已经有同名成员，请换一个名称。',
    alertAddMembersFirstTitle: '请先添加成员',
    alertAddMembersFirstBody: '账单至少需要一位群组成员。',
    alertBillNotFoundTitle: '未找到账单',
    alertBillNotFoundBody: '无法加载这笔账单。',
    alertBillNotReadyTitle: '账单尚未准备好',
    alertDeleteBillTitle: '删除这笔账单？',
    alertDeleteBillBody: '这会从群组中删除该账单及其分摊记录。',
    alertDeleteGroupTitle: '删除这个群组？',
    alertDeleteGroupBody: (groupName) => `这将永久删除 ${groupName}、其成员以及其中所有账单。`,
    alertMemberCannotBeRemovedTitle: '无法移除成员',
    alertMemberCannotBeRemovedBody: (memberName) =>
      `${memberName} 仍然出现在至少一笔账单中，请先把他/她从这些账单里移除。`,
    alertRemoveMemberTitle: '移除这位成员？',
    alertRemoveMemberBody: (memberName) => `${memberName} 将从群组中移除。`,
    actionDelete: '删除',
    actionCancel: '取消',
    actionRemove: '移除',
    languageToggleLabel: 'EN',
  },
};

export function getCopy(language: AppLanguage) {
  return translations[language];
}
