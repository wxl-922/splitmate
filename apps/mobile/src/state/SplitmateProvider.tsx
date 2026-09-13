import type { Dispatch, ReactNode, SetStateAction } from 'react';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AVATAR_OPTIONS } from '../constants';
import { getCopy } from '../i18n';
import type { AppCopy, AppLanguage } from '../i18n';
import { getAppSetting, initializeDatabase, setAppSetting } from '../lib/database';
import { parseDateParts } from '../lib/date';
import { centsToInput, parseAmountInput, sanitizeAmountInput } from '../lib/money';
import {
  buildBillDraft,
  copySavedGroupMembersToGroup,
  createGroup,
  createMember,
  createTransfer,
  deleteBill,
  deleteGroup as deleteGroupRecord,
  deleteTransfer,
  getGroupDetail,
  groupNameExists,
  listGroups,
  listSavedGroups,
  memberNameExists,
  removeMember,
  saveBill,
  updateGroup as updateGroupRecord,
  updateMember as updateMemberRecord,
} from '../lib/repository';
import { rebalanceAllocations, resetAllocationsEven } from '../lib/split';
import type {
  BillDraft,
  EditableAllocation,
  GroupDetail,
  GroupSummary,
  SavedGroupSummary,
} from '../types';
import { sumIncluded } from '../utils/display';
import { sharedStyles as styles } from '../styles/sharedStyles';

type AllocationSectionName = 'payments' | 'shares';

type SplitmateContextValue = {
  isReady: boolean;
  language: AppLanguage;
  copy: AppCopy;
  groups: GroupSummary[];
  savedGroups: SavedGroupSummary[];
  groupDetail: GroupDetail | null;
  billDraft: BillDraft | null;
  billSearchQuery: string;
  newGroupName: string;
  groupNameInput: string;
  memberName: string;
  memberAvatar: string;
  editingMemberId: string | null;
  activeAllocationInput: { section: AllocationSectionName; memberId: string } | null;
  setBillSearchQuery: (value: string) => void;
  setNewGroupName: (value: string) => void;
  setGroupNameInput: (value: string) => void;
  setMemberName: (value: string) => void;
  setMemberAvatar: (value: string) => void;
  setBillDraft: Dispatch<SetStateAction<BillDraft | null>>;
  toggleLanguage: () => void;
  refreshGroups: () => void;
  refreshSavedGroups: () => void;
  refreshGroup: (groupId: string) => void;
  loadGroup: (groupId: string) => void;
  resetMemberForm: () => void;
  createGroupFromInput: (savedGroupId?: string) => GroupSummary | null;
  handleAddMember: (groupId: string) => void;
  handleStartEditMember: (memberId: string, name: string, avatar: string) => void;
  handleUpdateGroupName: (groupId: string) => void;
  openBillDraft: (groupId: string, billId?: string) => boolean;
  updateDraftTotal: (value: string) => void;
  updateDraftDatePart: (part: 'year' | 'month' | 'day', value: string) => string;
  updateAllocationAmount: (section: AllocationSectionName, memberId: string, value: string) => void;
  addAllocationMember: (section: AllocationSectionName, memberId: string) => void;
  removeAllocationMember: (section: AllocationSectionName, memberId: string) => void;
  resetSectionEven: (section: AllocationSectionName) => void;
  handleAllocationFocus: (section: AllocationSectionName, memberId: string) => void;
  handleAllocationBlur: (section: AllocationSectionName) => void;
  saveCurrentBill: () => string | null;
  confirmDeleteBill: (billId: string, groupId: string, onDeleted?: () => void) => void;
  confirmDeleteGroup: (groupId: string, groupName: string, onDeleted?: () => void) => void;
  recordTransfer: (
    groupId: string,
    fromMemberId: string,
    toMemberId: string,
    amountCents: number
  ) => boolean;
  confirmDeleteTransfer: (transferId: string, groupId: string) => void;
  isMemberReferenced: (memberId: string) => boolean;
  confirmRemoveMember: (memberId: string, memberName: string, groupId: string) => void;
};

const SplitmateContext = createContext<SplitmateContextValue | null>(null);

function syncAllocationInputs(
  entries: EditableAllocation[],
  activeInput?: { section: AllocationSectionName; memberId: string }
) {
  return entries.map((entry) => ({
    ...entry,
    amountInput: !entry.included
      ? ''
      : activeInput?.memberId === entry.memberId
        ? entry.amountInput
        : centsToInput(entry.amountCents),
  }));
}

function validateDraft(draft: BillDraft, copy: AppCopy) {
  if (!draft.name.trim()) {
    return copy.validationBillNameRequired;
  }

  if (draft.totalCents <= 0) {
    return copy.validationTotalRequired;
  }

  if (!parseDateParts(draft.billYearInput, draft.billMonthInput, draft.billDayInput)) {
    return copy.validationDateRequired;
  }

  const paymentCount = draft.payments.filter((entry) => entry.included).length;
  const shareCount = draft.shares.filter((entry) => entry.included).length;

  if (paymentCount === 0 || shareCount === 0) {
    return copy.validationParticipantsRequired;
  }

  if (sumIncluded(draft.payments) !== draft.totalCents) {
    return copy.validationPaymentsMismatch;
  }

  if (sumIncluded(draft.shares) !== draft.totalCents) {
    return copy.validationSharesMismatch;
  }

  return null;
}

export function SplitmateProvider({ children }: { children: ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [language, setLanguage] = useState<AppLanguage>('zh');
  const [groups, setGroups] = useState<GroupSummary[]>([]);
  const [savedGroups, setSavedGroups] = useState<SavedGroupSummary[]>([]);
  const [groupDetail, setGroupDetail] = useState<GroupDetail | null>(null);
  const [billDraft, setBillDraft] = useState<BillDraft | null>(null);
  const [billSearchQuery, setBillSearchQuery] = useState('');
  const [newGroupName, setNewGroupName] = useState('');
  const [groupNameInput, setGroupNameInput] = useState('');
  const [memberName, setMemberName] = useState('');
  const [memberAvatar, setMemberAvatar] = useState(AVATAR_OPTIONS[0]);
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [activeAllocationInput, setActiveAllocationInput] = useState<{
    section: AllocationSectionName;
    memberId: string;
  } | null>(null);
  const copy = useMemo(() => getCopy(language), [language]);

  function refreshGroups() {
    setGroups(listGroups());
  }

  function refreshSavedGroups() {
    setSavedGroups(listSavedGroups());
  }

  function refreshGroup(groupId: string) {
    setGroupDetail(getGroupDetail(groupId));
    refreshGroups();
  }

  function loadGroup(groupId: string) {
    refreshGroup(groupId);
  }

  function resetMemberForm() {
    setMemberName('');
    setMemberAvatar(AVATAR_OPTIONS[0]);
    setEditingMemberId(null);
  }

  function toggleLanguage() {
    const nextLanguage = language === 'en' ? 'zh' : 'en';
    setAppSetting('language', nextLanguage);
    setLanguage(nextLanguage);
  }

  useEffect(() => {
    initializeDatabase();
    const savedLanguage = getAppSetting('language');

    if (savedLanguage === 'en' || savedLanguage === 'zh') {
      setLanguage(savedLanguage);
    }

    refreshGroups();
    refreshSavedGroups();
    setIsReady(true);
  }, []);

  function createGroupFromInput(savedGroupId?: string) {
    const trimmedName = newGroupName.trim();

    if (!trimmedName) {
      Alert.alert(copy.alertGroupNameNeededTitle, copy.alertGroupNameCreateBody);
      return null;
    }

    if (groupNameExists(trimmedName)) {
      Alert.alert(copy.alertDuplicateGroupNameTitle, copy.alertDuplicateGroupNameBody);
      return null;
    }

    const group = createGroup(trimmedName);
    const memberCount = savedGroupId
      ? copySavedGroupMembersToGroup(group.id, savedGroupId)
      : 0;
    setNewGroupName('');
    refreshGroups();
    return { ...group, memberCount, billCount: 0, totalCents: 0 };
  }

  function handleAddMember(groupId: string) {
    const trimmedName = memberName.trim();

    if (!trimmedName) {
      Alert.alert(copy.alertMemberNameNeededTitle, copy.alertMemberNameNeededBody);
      return;
    }

    const hasDuplicateName = memberNameExists(groupId, trimmedName, editingMemberId ?? undefined);

    if (hasDuplicateName) {
      Alert.alert(copy.alertDuplicateMemberNameTitle, copy.alertDuplicateMemberNameBody);
      return;
    }

    if (editingMemberId) {
      updateMemberRecord(editingMemberId, groupId, trimmedName, memberAvatar);
    } else {
      createMember(groupId, trimmedName, memberAvatar);
    }

    resetMemberForm();
    refreshGroup(groupId);
  }

  function handleStartEditMember(memberId: string, name: string, avatar: string) {
    setEditingMemberId(memberId);
    setMemberName(name);
    setMemberAvatar(avatar);
  }

  function handleUpdateGroupName(groupId: string) {
    if (!groupDetail) {
      return;
    }

    const trimmedName = groupNameInput.trim();

    if (!trimmedName) {
      Alert.alert(copy.alertGroupNameNeededTitle, copy.alertGroupNameSaveBody);
      return;
    }

    if (trimmedName === groupDetail.group.name) {
      return;
    }

    if (groupNameExists(trimmedName, groupId)) {
      Alert.alert(copy.alertDuplicateGroupNameTitle, copy.alertDuplicateGroupNameBody);
      return;
    }

    updateGroupRecord(groupId, trimmedName);
    refreshGroup(groupId);
  }

  function openBillDraft(groupId: string, billId?: string) {
    const nextDraft = buildBillDraft(groupId, billId);

    if (!nextDraft) {
      Alert.alert(copy.alertBillNotFoundTitle, copy.alertBillNotFoundBody);
      return false;
    }

    if (nextDraft.payments.length === 0) {
      Alert.alert(copy.alertAddMembersFirstTitle, copy.alertAddMembersFirstBody);
      return false;
    }

    setActiveAllocationInput(null);
    setBillDraft(nextDraft);
    return true;
  }

  function updateDraftTotal(value: string) {
    if (!billDraft) {
      return;
    }

    const sanitized = sanitizeAmountInput(value);
    const totalCents = parseAmountInput(sanitized);

    setBillDraft({
      ...billDraft,
      totalInput: sanitized,
      totalCents,
      payments: syncAllocationInputs(
        rebalanceAllocations(billDraft.payments, totalCents),
        activeAllocationInput?.section === 'payments' ? activeAllocationInput : undefined
      ),
      shares: syncAllocationInputs(
        rebalanceAllocations(billDraft.shares, totalCents),
        activeAllocationInput?.section === 'shares' ? activeAllocationInput : undefined
      ),
    });
  }

  function updateDraftDatePart(part: 'year' | 'month' | 'day', value: string) {
    if (!billDraft) {
      return '';
    }

    const sanitized = value.replace(/\D/g, '');
    const nextDraft = {
      ...billDraft,
      billYearInput: part === 'year' ? sanitized.slice(0, 4) : billDraft.billYearInput,
      billMonthInput: part === 'month' ? sanitized.slice(0, 2) : billDraft.billMonthInput,
      billDayInput: part === 'day' ? sanitized.slice(0, 2) : billDraft.billDayInput,
    };
    const parsedDate = parseDateParts(
      nextDraft.billYearInput,
      nextDraft.billMonthInput,
      nextDraft.billDayInput
    );

    setBillDraft({
      ...nextDraft,
      billDate: parsedDate ?? billDraft.billDate,
    });

    return sanitized;
  }

  function addAllocationMember(section: AllocationSectionName, memberId: string) {
    if (!billDraft) {
      return;
    }

    if (activeAllocationInput?.section === section) {
      setActiveAllocationInput(null);
    }

    const nextEntries = rebalanceAllocations(
      billDraft[section].map((entry) =>
        entry.memberId === memberId
          ? {
              ...entry,
              included: true,
              isManual: false,
              amountCents: 0,
              amountInput: centsToInput(0),
            }
          : entry
      ),
      billDraft.totalCents,
      memberId
    );

    setBillDraft({
      ...billDraft,
      [section]: syncAllocationInputs(nextEntries),
    });
  }

  function removeAllocationMember(section: AllocationSectionName, memberId: string) {
    if (!billDraft) {
      return;
    }

    if (activeAllocationInput?.section === section) {
      setActiveAllocationInput(null);
    }

    const nextEntries = rebalanceAllocations(
      billDraft[section].map((entry) =>
        entry.memberId === memberId
          ? {
              ...entry,
              included: false,
              isManual: false,
              amountCents: 0,
              amountInput: '',
            }
          : entry
      ),
      billDraft.totalCents
    );

    setBillDraft({
      ...billDraft,
      [section]: syncAllocationInputs(nextEntries),
    });
  }

  function updateAllocationAmount(section: AllocationSectionName, memberId: string, value: string) {
    if (!billDraft) {
      return;
    }

    const sanitized = sanitizeAmountInput(value);
    const amountCents = parseAmountInput(sanitized);
    const nextActiveInput = { section, memberId } satisfies {
      section: AllocationSectionName;
      memberId: string;
    };
    const nextEntries = rebalanceAllocations(
      billDraft[section].map((entry) =>
        entry.memberId === memberId
          ? {
              ...entry,
              included: true,
              isManual: true,
              amountCents,
              amountInput: sanitized,
            }
          : entry
      ),
      billDraft.totalCents,
      memberId,
      { allowManualImbalance: true }
    );

    setActiveAllocationInput(nextActiveInput);
    setBillDraft({
      ...billDraft,
      [section]: syncAllocationInputs(
        nextEntries.map((entry) =>
          entry.memberId === memberId
            ? {
                ...entry,
                amountInput: sanitized,
              }
            : entry
        ),
        nextActiveInput
      ),
    });
  }

  function resetSectionEven(section: AllocationSectionName) {
    if (!billDraft) {
      return;
    }

    if (activeAllocationInput?.section === section) {
      setActiveAllocationInput(null);
    }

    const nextEntries = resetAllocationsEven(billDraft[section], billDraft.totalCents);
    setBillDraft({
      ...billDraft,
      [section]: syncAllocationInputs(nextEntries),
    });
  }

  function handleAllocationFocus(section: AllocationSectionName, memberId: string) {
    setActiveAllocationInput({ section, memberId });
  }

  function handleAllocationBlur(section: AllocationSectionName) {
    if (!billDraft) {
      return;
    }

    setActiveAllocationInput(null);
    setBillDraft({
      ...billDraft,
      [section]: syncAllocationInputs(billDraft[section]),
    });
  }

  function saveCurrentBill() {
    if (!billDraft) {
      return null;
    }

    const validationError = validateDraft(billDraft, copy);

    if (validationError) {
      Alert.alert(copy.alertBillNotReadyTitle, validationError);
      return null;
    }

    saveBill(billDraft);
    refreshGroup(billDraft.groupId);
    const groupId = billDraft.groupId;
    setBillDraft(null);
    return groupId;
  }

  function confirmDeleteBill(billId: string, groupId: string, onDeleted?: () => void) {
    Alert.alert(copy.alertDeleteBillTitle, copy.alertDeleteBillBody, [
      { text: copy.actionCancel, style: 'cancel' },
      {
        text: copy.actionDelete,
        style: 'destructive',
        onPress: () => {
          deleteBill(billId, groupId);
          refreshGroup(groupId);
          setBillDraft(null);
          onDeleted?.();
        },
      },
    ]);
  }

  function confirmDeleteGroup(groupId: string, groupName: string, onDeleted?: () => void) {
    Alert.alert(
      copy.alertDeleteGroupTitle,
      copy.alertDeleteGroupBody(groupName),
      [
        { text: copy.actionCancel, style: 'cancel' },
        {
          text: copy.actionDelete,
          style: 'destructive',
          onPress: () => {
            deleteGroupRecord(groupId);
            setBillDraft(null);
            setGroupDetail(null);
            setGroupNameInput('');
            refreshGroups();
            onDeleted?.();
          },
        },
      ]
    );
  }

  function recordTransfer(
    groupId: string,
    fromMemberId: string,
    toMemberId: string,
    amountCents: number
  ) {
    const wasCreated = createTransfer(groupId, fromMemberId, toMemberId, amountCents);

    if (wasCreated) {
      refreshGroup(groupId);
    }

    return wasCreated;
  }

  function confirmDeleteTransfer(transferId: string, groupId: string) {
    Alert.alert(copy.alertDeleteTransferTitle, copy.alertDeleteTransferBody, [
      { text: copy.actionCancel, style: 'cancel' },
      {
        text: copy.actionDelete,
        style: 'destructive',
        onPress: () => {
          deleteTransfer(transferId, groupId);
          refreshGroup(groupId);
        },
      },
    ]);
  }

  function isMemberReferenced(memberId: string) {
    if (!groupDetail) {
      return false;
    }

    return (
      groupDetail.bills.some(
        (bill) =>
          bill.payments.some((entry) => entry.memberId === memberId && entry.included) ||
          bill.shares.some((entry) => entry.memberId === memberId && entry.included)
      ) ||
      groupDetail.recordedTransfers.some(
        (transfer) =>
          transfer.fromMemberId === memberId || transfer.toMemberId === memberId
      )
    );
  }

  function confirmRemoveMember(memberId: string, memberName: string, groupId: string) {
    if (isMemberReferenced(memberId)) {
      Alert.alert(copy.alertMemberCannotBeRemovedTitle, copy.alertMemberCannotBeRemovedBody(memberName));
      return;
    }

    Alert.alert(
      copy.alertRemoveMemberTitle,
      copy.alertRemoveMemberBody(memberName),
      [
        { text: copy.actionCancel, style: 'cancel' },
        {
          text: copy.actionRemove,
          style: 'destructive',
          onPress: () => {
            const wasRemoved = removeMember(memberId, groupId);

            if (!wasRemoved) {
              Alert.alert(copy.alertMemberCannotBeRemovedTitle, copy.alertMemberCannotBeRemovedBody(memberName));
              return;
            }

            if (editingMemberId === memberId) {
              resetMemberForm();
            }
            refreshGroup(groupId);
          },
        },
      ]
    );
  }

  return (
    <SplitmateContext.Provider
      value={{
        isReady,
        language,
        copy,
        groups,
        savedGroups,
        groupDetail,
        billDraft,
        billSearchQuery,
        newGroupName,
        groupNameInput,
        memberName,
        memberAvatar,
        editingMemberId,
        activeAllocationInput,
        setBillSearchQuery,
        setNewGroupName,
        setGroupNameInput,
        setMemberName,
        setMemberAvatar,
        setBillDraft,
        toggleLanguage,
        refreshGroups,
        refreshSavedGroups,
        refreshGroup,
        loadGroup,
        resetMemberForm,
        createGroupFromInput,
        handleAddMember,
        handleStartEditMember,
        handleUpdateGroupName,
        openBillDraft,
        updateDraftTotal,
        updateDraftDatePart,
        updateAllocationAmount,
        addAllocationMember,
        removeAllocationMember,
        resetSectionEven,
        handleAllocationFocus,
        handleAllocationBlur,
        saveCurrentBill,
        confirmDeleteBill,
        confirmDeleteGroup,
        recordTransfer,
        confirmDeleteTransfer,
        isMemberReferenced,
        confirmRemoveMember,
      }}
    >
      {isReady ? (
        children
      ) : (
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.loadingWrap}>
            <Text style={styles.loadingTitle}>{copy.loadingTitle}</Text>
          </View>
        </SafeAreaView>
      )}
    </SplitmateContext.Provider>
  );
}

export function useSplitmate() {
  const context = useContext(SplitmateContext);

  if (!context) {
    throw new Error('useSplitmate must be used within SplitmateProvider');
  }

  return context;
}
