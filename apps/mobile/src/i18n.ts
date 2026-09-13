export type AppLanguage = 'en' | 'zh';

export type AppCopy = {
  appTitle: string;
  billGroupsTab: string;
  groupsTab: string;
  settingsTab: string;
  languageSetting: string;
  currentLanguage: string;
  createSavedGroup: string;
  createSavedGroupAction: string;
  savedGroupNamePlaceholder: string;
  yourSavedGroups: string;
  searchSavedGroupsPlaceholder: string;
  noMatchingSavedGroups: string;
  savedGroupCardMeta: (memberCount: number) => string;
  chooseMemberSource: string;
  addMembersManually: string;
  savedGroupSettings: string;
  saveSavedGroupName: string;
  deleteSavedGroup: string;
  done: string;
  nameStepTitle: string;
  membersStepTitle: string;
  memberSourceLabel: string;
  memberSourcePlaceholder: string;
  searchMemberSourcePlaceholder: string;
  manualMemberSourceMeta: string;
  copiedMemberSourceMeta: (memberCount: number) => string;
  noMatchingMemberSources: string;
  members: string;
  bills: string;
  newBill: string;
  createGroup: string;
  createGroupAction: string;
  yourGroups: string;
  groupNamePlaceholder: string;
  searchBillGroupsPlaceholder: string;
  noMatchingBillGroups: string;
  nothingYet: string;
  groupCardMeta: (memberCount: number, billCount: number) => string;
  tracked: string;
  settleUp: string;
  transferCount: (count: number) => string;
  allSettled: string;
  transferHistory: string;
  recordTransfer: string;
  transferAmount: string;
  noTransfersYet: string;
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
  memberTotalSpent: string;
  memberTotalPaid: string;
  memberBillDetails: string;
  memberPaid: string;
  memberSpent: string;
  noMemberBills: string;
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
  validationTransferPeopleRequired: string;
  validationTransferSameMember: string;
  validationTransferAmountRequired: string;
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
  alertTransferNotReadyTitle: string;
  alertDeleteTransferTitle: string;
  alertDeleteTransferBody: string;
  alertDeleteGroupTitle: string;
  alertDeleteGroupBody: (groupName: string) => string;
  alertMemberCannotBeRemovedTitle: string;
  alertMemberCannotBeRemovedBody: (memberName: string) => string;
  alertRemoveMemberTitle: string;
  alertRemoveMemberBody: (memberName: string) => string;
  alertSavedGroupNameNeededTitle: string;
  alertSavedGroupNameNeededBody: string;
  alertDuplicateSavedGroupNameTitle: string;
  alertDuplicateSavedGroupNameBody: string;
  alertDuplicateSavedGroupMemberBody: string;
  alertMemberSourceNeededTitle: string;
  alertMemberSourceNeededBody: string;
  alertDeleteSavedGroupTitle: string;
  alertDeleteSavedGroupBody: (groupName: string) => string;
  alertRemoveSavedGroupMemberBody: (memberName: string) => string;
  actionDelete: string;
  actionCancel: string;
  actionRemove: string;
  languageToggleLabel: string;
};

const translations: Record<AppLanguage, AppCopy> = {
  en: {
    appTitle: 'Splitmate',
    billGroupsTab: 'Bill groups',
    groupsTab: 'Groups',
    settingsTab: 'Settings',
    languageSetting: 'Language',
    currentLanguage: 'English',
    createSavedGroup: 'Create group',
    createSavedGroupAction: 'Create group',
    savedGroupNamePlaceholder: 'Group name',
    yourSavedGroups: 'Groups',
    searchSavedGroupsPlaceholder: 'Search groups',
    noMatchingSavedGroups: 'No matching groups',
    savedGroupCardMeta: (memberCount) => `${memberCount} members`,
    chooseMemberSource: 'Start with members',
    addMembersManually: 'Add manually',
    savedGroupSettings: 'Group settings',
    saveSavedGroupName: 'Save group name',
    deleteSavedGroup: 'Delete group',
    done: 'Done',
    nameStepTitle: 'Name',
    membersStepTitle: 'Members',
    memberSourceLabel: 'Member source',
    memberSourcePlaceholder: 'Choose how to add members',
    searchMemberSourcePlaceholder: 'Search groups',
    manualMemberSourceMeta: 'Add people one by one',
    copiedMemberSourceMeta: (memberCount) => `Copy ${memberCount} members`,
    noMatchingMemberSources: 'No matching groups',
    members: 'Members',
    bills: 'Bills',
    newBill: 'New bill',
    createGroup: 'Create a bill group',
    createGroupAction: 'Create bill group',
    yourGroups: 'Your bill groups',
    groupNamePlaceholder: 'Bill group name',
    searchBillGroupsPlaceholder: 'Search bill groups',
    noMatchingBillGroups: 'No matching bill groups',
    nothingYet: 'Nothing yet',
    groupCardMeta: (memberCount, billCount) => `${memberCount} members • ${billCount} bills`,
    tracked: 'Tracked',
    settleUp: 'Settle up',
    transferCount: (count) => `${count} transfers`,
    allSettled: 'All settled',
    transferHistory: 'Transfer history',
    recordTransfer: 'Record transfer',
    transferAmount: 'Amount',
    noTransfersYet: 'No transfers recorded yet',
    senderLabel: 'Sender',
    receiverLabel: 'Receiver',
    transferSummary: (fromAvatar, fromName, toAvatar, toName) =>
      `${fromAvatar} ${fromName} sends ${toAvatar} ${toName}`,
    receivesAmount: (amount) => `Receives ${amount}`,
    sendsAmount: (amount) => `Sends ${amount}`,
    groupSettings: 'Bill group settings',
    saveGroupName: 'Save bill group name',
    deleteGroup: 'Delete bill group',
    membersSectionTitle: 'Members',
    memberNamePlaceholder: 'Member name',
    addMember: 'Add member',
    saveMember: 'Save member',
    cancel: 'Cancel',
    noMembersYet: 'No members yet',
    memberTotalSpent: 'Total spent',
    memberTotalPaid: 'Total paid',
    memberBillDetails: 'Bill details',
    memberPaid: 'Paid',
    memberSpent: 'Spent',
    noMemberBills: 'No bill activity yet',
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
    validationTransferPeopleRequired: 'Choose both a sender and a receiver.',
    validationTransferSameMember: 'Sender and receiver must be different people.',
    validationTransferAmountRequired: 'Transfer amount must be greater than zero.',
    alertGroupNameNeededTitle: 'Bill group name needed',
    alertGroupNameCreateBody: 'Give the bill group a name before creating it.',
    alertGroupNameSaveBody: 'Give the bill group a name before saving it.',
    alertDuplicateGroupNameTitle: 'Duplicate bill group name',
    alertDuplicateGroupNameBody: 'A bill group with this name already exists. Please choose a different name.',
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
    alertTransferNotReadyTitle: 'Transfer not ready',
    alertDeleteTransferTitle: 'Delete this transfer?',
    alertDeleteTransferBody: 'The settlement balance will be recalculated without this transfer.',
    alertDeleteGroupTitle: 'Delete this bill group?',
    alertDeleteGroupBody: (groupName) =>
      `This will permanently remove ${groupName}, its members, and every bill in it.`,
    alertMemberCannotBeRemovedTitle: 'Member cannot be removed',
    alertMemberCannotBeRemovedBody: (memberName) =>
      `${memberName} is still used by a bill or transfer record. Remove those records first.`,
    alertRemoveMemberTitle: 'Remove this member?',
    alertRemoveMemberBody: (memberName) => `${memberName} will be removed from the group.`,
    alertSavedGroupNameNeededTitle: 'Group name needed',
    alertSavedGroupNameNeededBody: 'Give the group a name first.',
    alertDuplicateSavedGroupNameTitle: 'Duplicate group name',
    alertDuplicateSavedGroupNameBody: 'A group with this name already exists.',
    alertDuplicateSavedGroupMemberBody: 'This group already has a member with that name.',
    alertMemberSourceNeededTitle: 'Choose a member source',
    alertMemberSourceNeededBody: 'Select a group or choose manual entry before finishing.',
    alertDeleteSavedGroupTitle: 'Delete this group?',
    alertDeleteSavedGroupBody: (groupName) =>
      `This removes ${groupName}. Bill groups previously created from it are not affected.`,
    alertRemoveSavedGroupMemberBody: (memberName) =>
      `${memberName} will be removed from this group.`,
    actionDelete: 'Delete',
    actionCancel: 'Cancel',
    actionRemove: 'Remove',
    languageToggleLabel: '中文',
  },
  zh: {
    appTitle: 'Splitmate',
    billGroupsTab: '账单组',
    groupsTab: '群组',
    settingsTab: '设置',
    languageSetting: '语言',
    currentLanguage: '简体中文',
    createSavedGroup: '创建群组',
    createSavedGroupAction: '创建群组',
    savedGroupNamePlaceholder: '群组名称',
    yourSavedGroups: '群组',
    searchSavedGroupsPlaceholder: '搜索群组',
    noMatchingSavedGroups: '没有匹配的群组',
    savedGroupCardMeta: (memberCount) => `${memberCount} 位成员`,
    chooseMemberSource: '初始成员',
    addMembersManually: '手动添加',
    savedGroupSettings: '群组设置',
    saveSavedGroupName: '保存群组名称',
    deleteSavedGroup: '删除群组',
    done: '完成',
    nameStepTitle: '名称',
    membersStepTitle: '成员',
    memberSourceLabel: '成员来源',
    memberSourcePlaceholder: '选择添加成员的方式',
    searchMemberSourcePlaceholder: '搜索群组',
    manualMemberSourceMeta: '逐个添加成员',
    copiedMemberSourceMeta: (memberCount) => `复制 ${memberCount} 位成员`,
    noMatchingMemberSources: '没有匹配的群组',
    members: '成员',
    bills: '账单',
    newBill: '新建账单',
    createGroup: '创建账单组',
    createGroupAction: '创建账单组',
    yourGroups: '你的账单组',
    groupNamePlaceholder: '账单组名称',
    searchBillGroupsPlaceholder: '搜索账单组',
    noMatchingBillGroups: '没有匹配的账单组',
    nothingYet: '还没有内容',
    groupCardMeta: (memberCount, billCount) => `${memberCount} 位成员 • ${billCount} 笔账单`,
    tracked: '已记录',
    settleUp: '结算',
    transferCount: (count) => `${count} 笔转账`,
    allSettled: '已全部结清',
    transferHistory: '转账记录',
    recordTransfer: '记录转账',
    transferAmount: '转账金额',
    noTransfersYet: '还没有转账记录',
    senderLabel: '付款方',
    receiverLabel: '收款方',
    transferSummary: (fromAvatar, fromName, toAvatar, toName) =>
      `${fromAvatar} ${fromName} 向 ${toAvatar} ${toName} 支付`,
    receivesAmount: (amount) => `应收 ${amount}`,
    sendsAmount: (amount) => `应付 ${amount}`,
    groupSettings: '账单组设置',
    saveGroupName: '保存账单组名称',
    deleteGroup: '删除账单组',
    membersSectionTitle: '成员',
    memberNamePlaceholder: '成员名称',
    addMember: '添加成员',
    saveMember: '保存成员',
    cancel: '取消',
    noMembersYet: '还没有成员',
    memberTotalSpent: '总花费',
    memberTotalPaid: '总付款',
    memberBillDetails: '账单明细',
    memberPaid: '付款',
    memberSpent: '花费',
    noMemberBills: '还没有账单记录',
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
    validationTransferPeopleRequired: '请选择付款方和收款方。',
    validationTransferSameMember: '付款方和收款方不能是同一个人。',
    validationTransferAmountRequired: '转账金额必须大于 0。',
    alertGroupNameNeededTitle: '需要账单组名称',
    alertGroupNameCreateBody: '请先输入账单组名称再创建。',
    alertGroupNameSaveBody: '请先输入账单组名称再保存。',
    alertDuplicateGroupNameTitle: '账单组名称重复',
    alertDuplicateGroupNameBody: '已经存在同名账单组，请换一个名称。',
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
    alertTransferNotReadyTitle: '转账尚未准备好',
    alertDeleteTransferTitle: '删除这笔转账？',
    alertDeleteTransferBody: '删除后，结算余额会重新计算。',
    alertDeleteGroupTitle: '删除这个账单组？',
    alertDeleteGroupBody: (groupName) => `这将永久删除 ${groupName}、其成员以及其中所有账单。`,
    alertMemberCannotBeRemovedTitle: '无法移除成员',
    alertMemberCannotBeRemovedBody: (memberName) =>
      `${memberName} 仍然出现在账单或转账记录中，请先移除相关记录。`,
    alertRemoveMemberTitle: '移除这位成员？',
    alertRemoveMemberBody: (memberName) => `${memberName} 将从群组中移除。`,
    alertSavedGroupNameNeededTitle: '需要群组名称',
    alertSavedGroupNameNeededBody: '请先输入群组名称。',
    alertDuplicateSavedGroupNameTitle: '群组名称重复',
    alertDuplicateSavedGroupNameBody: '已经存在同名群组。',
    alertDuplicateSavedGroupMemberBody: '这个群组中已经有同名成员。',
    alertMemberSourceNeededTitle: '请选择成员来源',
    alertMemberSourceNeededBody: '完成前，请选择一个群组或选择手动添加。',
    alertDeleteSavedGroupTitle: '删除这个群组？',
    alertDeleteSavedGroupBody: (groupName) =>
      `这会删除 ${groupName}，之前用它创建的账单组不会受到影响。`,
    alertRemoveSavedGroupMemberBody: (memberName) => `${memberName} 将从这个群组中移除。`,
    actionDelete: '删除',
    actionCancel: '取消',
    actionRemove: '移除',
    languageToggleLabel: 'EN',
  },
};

export function getCopy(language: AppLanguage) {
  return translations[language];
}
