import type { AvatarColor } from './constants';

export type AppLanguage = 'en' | 'zh';

export type AppCopy = {
  appTitle: string;
  billGroupsTab: string;
  groupsTab: string;
  settingsTab: string;
  languageSetting: string;
  themeSetting: string;
  lightTheme: string;
  darkTheme: string;
  versionLabel: string;
  createSavedGroup: string;
  createSavedGroupAction: string;
  savedGroupNamePlaceholder: string;
  yourSavedGroups: string;
  searchSavedGroupsPlaceholder: string;
  noMatchingSavedGroups: string;
  savedGroupSettings: string;
  saveSavedGroupName: string;
  deleteSavedGroup: string;
  done: string;
  members: string;
  bills: string;
  createGroup: string;
  createGroupAction: string;
  yourGroups: string;
  groupNamePlaceholder: string;
  searchBillGroupsPlaceholder: string;
  noMatchingBillGroups: string;
  nothingYet: string;
  settleUp: string;
  transferCount: (count: number) => string;
  allSettled: string;
  transferHistory: string;
  recordTransfer: string;
  transferAmount: string;
  noTransfersYet: string;
  senderLabel: string;
  receiverLabel: string;
  groupSettings: string;
  saveGroupName: string;
  deleteGroup: string;
  memberNamePlaceholder: string;
  addMember: string;
  cancel: string;
  ok: string;
  noMembersYet: string;
  memberTotalSpent: string;
  memberTotalPaid: string;
  memberBillDetails: string;
  noMemberBills: string;
  newBillAction: string;
  searchBillsPlaceholder: string;
  aiBillCreationPlaceholder: string;
  aiBillCreationAction: string;
  aiBillCreationUseDraftAction: string;
  aiBillCreationPaidByLabel: string;
  aiBillCreationSharedByLabel: string;
  aiBillCreationSharedByDefaultAll: string;
  aiBillCreationEmptyPrompt: string;
  noBillsYet: string;
  noMatchingBills: string;
  nameField: string;
  billNamePlaceholder: string;
  dateField: string;
  today: string;
  previousMonth: string;
  nextMonth: string;
  previousYear: string;
  nextYear: string;
  whoPaid: string;
  whoShares: string;
  saveBill: string;
  createBill: string;
  billSettings: string;
  deleteBill: string;
  resetEven: string;
  noOneSelected: string;
  manual: string;
  loadingTitle: string;
  validationBillNameRequired: string;
  validationTotalRequired: string;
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
  alertMemberNameNeededBody: string;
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
  alertMemberCannotBeRemovedBody: (memberName: string) => string;
  alertSavedGroupNameNeededTitle: string;
  alertSavedGroupNameNeededBody: string;
  alertDuplicateSavedGroupNameTitle: string;
  alertDuplicateSavedGroupNameBody: string;
  alertDuplicateSavedGroupMemberBody: string;
  alertDeleteSavedGroupTitle: string;
  alertDeleteSavedGroupBody: (groupName: string) => string;
  actionDelete: string;
  actionCancel: string;
  back: string;
  membersUnit: (count: number) => string;
  billsUnit: (count: number) => string;
  transfersLeft: (count: number) => string;
  receivable: string;
  payable: string;
  showMorePeople: (count: number) => string;
  showMoreTransfers: (count: number) => string;
  showLess: string;
  viewAll: string;
  paysTo: (fromName: string, toName: string) => string;
  aiBillShort: string;
  sectionPeople: (label: string, count: number) => string;
  amountMissing: (amount: string) => string;
  amountOver: (amount: string) => string;
  amountTotal: (amount: string) => string;
  editingAmount: (name: string) => string;
  removeFromSection: string;
  editTotal: string;
  deleteDigit: string;
  avatarColors: Record<AvatarColor, string>;
  add: string;
  save: string;
  editMember: string;
  removeMember: string;
  confirmRemoveMember: (name: string) => string;
  addFromGroup: string;
  settledUp: string;
  unpaidCount: (count: number) => string;
  transfersShort: string;
  payersSummary: (name: string, count: number) => string;
  memberBillSummary: (paid: string, spent: string) => string;
  choosePerson: string;
  aiBillCreationPrompt: string;
  aiBillCreationExamples: (payer: string, friend: string) => string[];
  aiBillCreationRetry: string;
  aiSettingsSection: string;
  aiSettingsKeyInvalid: string;
  aiSettingsTitle: string;
  aiSettingsNotSet: string;
  aiSettingsApiKey: string;
  aiSettingsApiKeyPlaceholder: string;
  aiSettingsBaseUrl: string;
  aiSettingsBaseUrlPlaceholder: string;
  aiSettingsModelPlaceholder: string;
  aiSettingsModelRequired: string;
  aiSettingsModel: string;
  aiSettingsHint: string;
  aiSettingsTest: string;
  aiSettingsTesting: string;
  aiSettingsTestOk: string;
  aiSettingsSave: string;
  aiSettingsClear: string;
  aiSettingsClearConfirm: string;
  aiSettingsKeyRequired: string;
  aiSettingsInvalidUrl: string;
  aiKeyMissing: string;
  aiKeyMissingAction: string;
  aiKeyRejected: string;
  aiRateLimited: string;
  aiCheckingConnection: string;
  aiConnectionRetry: string;
  aiNetworkError: string;
  aiModelNotFound: string;
};

const translations: Record<AppLanguage, AppCopy> = {
  en: {
    appTitle: 'Splitmate',
    billGroupsTab: 'Bill groups',
    groupsTab: 'Groups',
    settingsTab: 'Settings',
    languageSetting: 'Language',
    themeSetting: 'Appearance',
    lightTheme: 'Light',
    darkTheme: 'Dark',
    versionLabel: 'Version',
    createSavedGroup: 'Create group',
    createSavedGroupAction: 'Create group',
    savedGroupNamePlaceholder: 'Group name',
    yourSavedGroups: 'Groups',
    searchSavedGroupsPlaceholder: 'Search groups',
    noMatchingSavedGroups: 'No matching groups',
    savedGroupSettings: 'Group settings',
    saveSavedGroupName: 'Save group name',
    deleteSavedGroup: 'Delete group',
    done: 'Done',
    members: 'Members',
    bills: 'Bills',
    createGroup: 'Create a bill group',
    createGroupAction: 'Create bill group',
    yourGroups: 'Your bill groups',
    groupNamePlaceholder: 'Bill group name',
    searchBillGroupsPlaceholder: 'Search bill groups',
    noMatchingBillGroups: 'No matching bill groups',
    nothingYet: 'Nothing yet',
    settleUp: 'Settle up',
    transferCount: (count) => `${count} ${count === 1 ? 'transfer' : 'transfers'}`,
    allSettled: 'All settled',
    transferHistory: 'Transfer history',
    recordTransfer: 'Record transfer',
    transferAmount: 'Amount',
    noTransfersYet: 'No transfers recorded yet',
    senderLabel: 'Sender',
    receiverLabel: 'Receiver',
    groupSettings: 'Bill group settings',
    saveGroupName: 'Save bill group name',
    deleteGroup: 'Delete bill group',
    memberNamePlaceholder: 'Member name',
    addMember: 'Add member',
    cancel: 'Cancel',
    ok: 'OK',
    noMembersYet: 'No members yet',
    memberTotalSpent: 'Total spent',
    memberTotalPaid: 'Total paid',
    memberBillDetails: 'Bill details',
    noMemberBills: 'No bill activity yet',
    newBillAction: 'New bill',
    searchBillsPlaceholder: 'Search bills',
    aiBillCreationPlaceholder: 'Who paid, how much, and who shared it',
    aiBillCreationAction: 'Create draft',
    aiBillCreationUseDraftAction: 'Use draft',
    aiBillCreationPaidByLabel: 'Paid by',
    aiBillCreationSharedByLabel: 'Shared by',
    aiBillCreationSharedByDefaultAll: 'All current members',
    aiBillCreationEmptyPrompt: 'Enter an expense description first.',
    noBillsYet: 'No bills yet',
    noMatchingBills: 'No matching bills',
    nameField: 'Name',
    billNamePlaceholder: 'Bill name',
    dateField: 'Date',
    today: 'Today',
    previousMonth: 'Previous month',
    nextMonth: 'Next month',
    previousYear: 'Previous year',
    nextYear: 'Next year',
    whoPaid: 'Who paid',
    whoShares: 'Who shares',
    saveBill: 'Save bill',
    createBill: 'Create bill',
    billSettings: 'Bill settings',
    deleteBill: 'Delete bill',
    resetEven: 'Reset even',
    noOneSelected: 'No one selected',
    manual: 'Manual',
    loadingTitle: 'Preparing Splitmate...',
    validationBillNameRequired: 'Bill name is required.',
    validationTotalRequired: 'Total amount must be greater than zero.',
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
    alertMemberNameNeededBody: 'Add a name so this person can appear in bills.',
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
    alertMemberCannotBeRemovedBody: (memberName) =>
      `${memberName} is still used by a bill or transfer record. Remove those records first.`,
    alertSavedGroupNameNeededTitle: 'Group name needed',
    alertSavedGroupNameNeededBody: 'Give the group a name first.',
    alertDuplicateSavedGroupNameTitle: 'Duplicate group name',
    alertDuplicateSavedGroupNameBody: 'A group with this name already exists.',
    alertDuplicateSavedGroupMemberBody: 'This group already has a member with that name.',
    alertDeleteSavedGroupTitle: 'Delete this group?',
    alertDeleteSavedGroupBody: (groupName) =>
      `This removes ${groupName}. Bill groups previously created from it are not affected.`,
    actionDelete: 'Delete',
    actionCancel: 'Cancel',
    back: 'Back',
    membersUnit: (count) => (count === 1 ? 'member' : 'members'),
    billsUnit: (count) => (count === 1 ? 'bill' : 'bills'),
    transfersLeft: (count) => `${count} ${count === 1 ? 'transfer' : 'transfers'} to settle`,
    receivable: 'Gets back',
    payable: 'Owes',
    showMorePeople: (count) => `Show ${count} more people`,
    showMoreTransfers: (count) => `Show ${count} more transfers`,
    showLess: 'Show less',
    viewAll: 'View all',
    paysTo: (fromName, toName) => `${fromName} pays ${toName}`,
    aiBillShort: 'AI bill',
    sectionPeople: (label, count) => `${label} (${count})`,
    amountMissing: (amount) => `${amount} left to assign`,
    amountOver: (amount) => `${amount} too much`,
    amountTotal: (amount) => `Total ${amount}`,
    editingAmount: (name) => `Editing ${name}'s amount`,
    removeFromSection: 'Remove',
    editTotal: 'Edit total',
    deleteDigit: 'Delete last digit',
    avatarColors: {
      blue: 'Initial on blue',
      teal: 'Initial on teal',
      green: 'Initial on green',
      terracotta: 'Initial on terracotta',
      red: 'Initial on red',
      pink: 'Initial on pink',
      purple: 'Initial on purple',
      violet: 'Initial on violet',
    },
    add: 'Add',
    save: 'Save',
    editMember: 'Edit member',
    removeMember: 'Remove member',
    confirmRemoveMember: (name) => `Remove ${name}`,
    addFromGroup: 'Add everyone from a group',
    settledUp: 'Settled up',
    unpaidCount: (count) => `${count} unpaid`,
    transfersShort: 'Transfers',
    payersSummary: (name, count) =>
      count === 1 ? `${name} paid` : `${name} and ${count - 1} more paid`,
    memberBillSummary: (paid, spent) => `Paid ${paid} · Spent ${spent}`,
    choosePerson: 'Choose',
    aiBillCreationPrompt: 'What did you spend?',
    aiBillCreationExamples: (payer, friend) => [
      `${payer} and ${friend} had hotpot yesterday, ${payer} paid 180`,
      `${payer} paid 45 for a taxi, split between everyone`,
    ],
    aiBillCreationRetry: 'Try again',
    aiSettingsSection: 'AI',
    aiSettingsKeyInvalid: 'This API key was rejected.',
    aiSettingsTitle: 'AI service',
    aiSettingsNotSet: 'Not set',
    aiSettingsApiKey: 'API key',
    aiSettingsApiKeyPlaceholder: 'Paste your API key',
    aiSettingsBaseUrl: 'Base URL',
    aiSettingsBaseUrlPlaceholder: 'e.g. https://api.example.com/v1',
    aiSettingsModelPlaceholder: 'Model name from your provider',
    aiSettingsModelRequired: 'Enter a model name.',
    aiSettingsModel: 'Model',
    aiSettingsHint: 'Enter the API key, base URL and model name from your provider. Any OpenAI-compatible service works. Your key is stored only on this device and is sent only to the address above.',
    aiSettingsTest: 'Test connection',
    aiSettingsTesting: 'Testing…',
    aiSettingsTestOk: 'Connected',
    aiSettingsSave: 'Save',
    aiSettingsClear: 'Clear settings',
    aiSettingsClearConfirm: 'Remove the saved AI service settings (API key, base URL and model) from this device?',
    aiSettingsKeyRequired: 'Enter an API key first.',
    aiSettingsInvalidUrl: 'Enter an address starting with https://',
    aiKeyMissing: 'Set up your AI service (API key, base URL and model) to use this.',
    aiKeyMissingAction: 'Set up API key',
    aiKeyRejected: 'The API key was rejected. Check it in Settings.',
    aiRateLimited: 'The AI service is busy or your credit has run out.',
    aiCheckingConnection: 'Connecting…',
    aiConnectionRetry: 'Try again',
    aiNetworkError: 'Could not reach the AI service. Check your connection or the base URL.',
    aiModelNotFound: 'The model or base URL was not found. Check them in Settings.',
  },
  zh: {
    appTitle: 'Splitmate',
    billGroupsTab: '账单组',
    groupsTab: '群组',
    settingsTab: '设置',
    languageSetting: '语言',
    themeSetting: '外观',
    lightTheme: '日间',
    darkTheme: '夜间',
    versionLabel: '版本',
    createSavedGroup: '创建群组',
    createSavedGroupAction: '创建群组',
    savedGroupNamePlaceholder: '群组名称',
    yourSavedGroups: '群组',
    searchSavedGroupsPlaceholder: '搜索群组',
    noMatchingSavedGroups: '没有匹配的群组',
    savedGroupSettings: '群组设置',
    saveSavedGroupName: '保存群组名称',
    deleteSavedGroup: '删除群组',
    done: '完成',
    members: '成员',
    bills: '账单',
    createGroup: '创建账单组',
    createGroupAction: '创建账单组',
    yourGroups: '你的账单组',
    groupNamePlaceholder: '账单组名称',
    searchBillGroupsPlaceholder: '搜索账单组',
    noMatchingBillGroups: '没有匹配的账单组',
    nothingYet: '还没有内容',
    settleUp: '结算',
    transferCount: (count) => `${count} 笔转账`,
    allSettled: '已全部结清',
    transferHistory: '转账记录',
    recordTransfer: '记录转账',
    transferAmount: '转账金额',
    noTransfersYet: '还没有转账记录',
    senderLabel: '付款方',
    receiverLabel: '收款方',
    groupSettings: '账单组设置',
    saveGroupName: '保存账单组名称',
    deleteGroup: '删除账单组',
    memberNamePlaceholder: '成员名称',
    addMember: '添加成员',
    cancel: '取消',
    ok: '知道了',
    noMembersYet: '还没有成员',
    memberTotalSpent: '总花费',
    memberTotalPaid: '总付款',
    memberBillDetails: '账单明细',
    noMemberBills: '还没有账单记录',
    newBillAction: '新建账单',
    searchBillsPlaceholder: '搜索账单',
    aiBillCreationPlaceholder: '说说谁付的、付了多少、和谁一起',
    aiBillCreationAction: '生成草稿',
    aiBillCreationUseDraftAction: '使用草稿',
    aiBillCreationPaidByLabel: '付款人',
    aiBillCreationSharedByLabel: '分摊人',
    aiBillCreationSharedByDefaultAll: '全部当前成员',
    aiBillCreationEmptyPrompt: '请先输入一段费用描述。',
    noBillsYet: '还没有账单',
    noMatchingBills: '没有匹配的账单',
    nameField: '名称',
    billNamePlaceholder: '账单名称',
    dateField: '日期',
    today: '今天',
    previousMonth: '上个月',
    nextMonth: '下个月',
    previousYear: '上一年',
    nextYear: '下一年',
    whoPaid: '谁付款了',
    whoShares: '谁参与分摊',
    saveBill: '保存账单',
    createBill: '创建账单',
    billSettings: '账单设置',
    deleteBill: '删除账单',
    resetEven: '恢复均分',
    noOneSelected: '尚未选择任何人',
    manual: '手动',
    loadingTitle: '正在准备 Splitmate...',
    validationBillNameRequired: '账单名称不能为空。',
    validationTotalRequired: '总额必须大于 0。',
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
    alertMemberNameNeededBody: '请输入名称，这样此成员才能出现在账单中。',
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
    alertMemberCannotBeRemovedBody: (memberName) =>
      `${memberName} 仍然出现在账单或转账记录中，请先移除相关记录。`,
    alertSavedGroupNameNeededTitle: '需要群组名称',
    alertSavedGroupNameNeededBody: '请先输入群组名称。',
    alertDuplicateSavedGroupNameTitle: '群组名称重复',
    alertDuplicateSavedGroupNameBody: '已经存在同名群组。',
    alertDuplicateSavedGroupMemberBody: '这个群组中已经有同名成员。',
    alertDeleteSavedGroupTitle: '删除这个群组？',
    alertDeleteSavedGroupBody: (groupName) =>
      `这会删除 ${groupName}，之前用它创建的账单组不会受到影响。`,
    actionDelete: '删除',
    actionCancel: '取消',
    back: '返回',
    membersUnit: () => '位成员',
    billsUnit: () => '笔账单',
    transfersLeft: (count) => `还差 ${count} 笔转账`,
    receivable: '应收',
    payable: '应付',
    showMorePeople: (count) => `展开其余 ${count} 人`,
    showMoreTransfers: (count) => `展开其余 ${count} 笔转账`,
    showLess: '收起',
    viewAll: '查看全部',
    paysTo: (fromName, toName) => `${fromName} 付给 ${toName}`,
    aiBillShort: 'AI 记账',
    sectionPeople: (label, count) => `${label} ${count} 人`,
    amountMissing: (amount) => `还差 ${amount}`,
    amountOver: (amount) => `超出 ${amount}`,
    amountTotal: (amount) => `合计 ${amount}`,
    editingAmount: (name) => `正在改 ${name} 的金额`,
    removeFromSection: '移出',
    editTotal: '修改总额',
    deleteDigit: '删除一位',
    avatarColors: {
      blue: '蓝色首字母',
      teal: '青绿色首字母',
      green: '绿色首字母',
      terracotta: '陶土色首字母',
      red: '红色首字母',
      pink: '粉色首字母',
      purple: '紫色首字母',
      violet: '蓝紫色首字母',
    },
    add: '添加',
    save: '保存',
    editMember: '编辑成员',
    removeMember: '移除成员',
    confirmRemoveMember: (name) => `移除 ${name}`,
    addFromGroup: '从群组一键添加',
    settledUp: '已结清',
    unpaidCount: (count) => `${count} 笔待转`,
    transfersShort: '转账',
    payersSummary: (name, count) => (count === 1 ? `${name} 付款` : `${name} 等 ${count} 人付款`),
    memberBillSummary: (paid, spent) => `付了 ${paid} · 花了 ${spent}`,
    choosePerson: '选择',
    aiBillCreationPrompt: '这笔钱怎么花的？',
    aiBillCreationExamples: (payer, friend) => [
      `昨天${payer}和${friend}吃火锅，${payer}付了180`,
      `${payer}打车付了45，大家平分`,
    ],
    aiBillCreationRetry: '重新生成',
    aiSettingsSection: 'AI',
    aiSettingsKeyInvalid: '这个 API Key 无效。',
    aiSettingsTitle: 'AI 服务',
    aiSettingsNotSet: '未设置',
    aiSettingsApiKey: 'API Key',
    aiSettingsApiKeyPlaceholder: '粘贴你的 API Key',
    aiSettingsBaseUrl: '接口地址',
    aiSettingsBaseUrlPlaceholder: '例如 https://api.example.com/v1',
    aiSettingsModelPlaceholder: '服务商提供的模型名称',
    aiSettingsModelRequired: '请填写模型名称。',
    aiSettingsModel: '模型',
    aiSettingsHint: '填写你的服务商提供的 API Key、接口地址和模型名称，支持任意 OpenAI 兼容接口。Key 只保存在这台设备上，只会发送到上面的接口地址。',
    aiSettingsTest: '测试连接',
    aiSettingsTesting: '测试中…',
    aiSettingsTestOk: '连接成功',
    aiSettingsSave: '保存',
    aiSettingsClear: '清除设置',
    aiSettingsClearConfirm: '要清除这台设备上保存的 AI 服务设置（API Key、接口地址和模型）吗？',
    aiSettingsKeyRequired: '请先填写 API Key。',
    aiSettingsInvalidUrl: '请输入以 https:// 开头的地址。',
    aiKeyMissing: '先在设置里填好 AI 服务（API Key、接口地址和模型）才能使用。',
    aiKeyMissingAction: '去设置',
    aiKeyRejected: 'API Key 无效，请到设置里检查。',
    aiRateLimited: 'AI 服务繁忙，或者额度已经用完。',
    aiCheckingConnection: '正在连接…',
    aiConnectionRetry: '重新连接',
    aiNetworkError: '连不上 AI 服务，请检查网络或接口地址。',
    aiModelNotFound: '找不到这个模型或接口地址，请到设置里检查。',
  },
};

export function getCopy(language: AppLanguage) {
  return translations[language];
}
