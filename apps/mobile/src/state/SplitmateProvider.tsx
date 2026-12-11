import type { Dispatch, ReactNode, SetStateAction } from 'react';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getCopy } from '../i18n';
import type { AppCopy, AppLanguage } from '../i18n';
import { getAppSetting, initializeDatabase, setAppSetting } from '../lib/database';
import { showDialog } from '../lib/dialog';
import { centsToInput, parseAmountInput, sanitizeAmountInput } from '../lib/money';
import {
  buildBillDraft,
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
  Person,
  SavedGroupSummary,
} from '../types';
import { sumIncluded } from '../utils/display';
import { useSharedStyles } from '../styles/sharedStyles';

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
  activeAllocationInput: { section: AllocationSectionName; memberId: string } | null;
  setBillSearchQuery: (value: string) => void;
  setBillDraft: Dispatch<SetStateAction<BillDraft | null>>;
  changeLanguage: (language: AppLanguage) => void;
  refreshGroups: () => void;
  refreshSavedGroups: () => void;
  refreshGroup: (groupId: string) => void;
  loadGroup: (groupId: string) => void;
  /** Returns the new group's id, or null if the name was rejected. */
  createGroupWithMembers: (
    name: string,
    members: Pick<Person, 'name' | 'avatar'>[]
  ) => string | null;
  renameGroup: (groupId: string, name: string) => void;
  /** Returns what is wrong with the input, or null once it is saved. */
  saveMember: (
    groupId: string,
    input: { id?: string; name: string; avatar: string }
  ) => string | null;
  deleteMember: (memberId: string, groupId: string) => void;
  openBillDraft: (groupId: string, billId?: string) => boolean;
  updateDraftTotal: (
    value: string,
    baseAllocations?: Pick<BillDraft, 'payments' | 'shares'>
  ) => void;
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
  const styles = useSharedStyles();
  const [isReady, setIsReady] = useState(false);
  const [language, setLanguage] = useState<AppLanguage>('zh');
  const [groups, setGroups] = useState<GroupSummary[]>([]);
  const [savedGroups, setSavedGroups] = useState<SavedGroupSummary[]>([]);
  const [groupDetail, setGroupDetail] = useState<GroupDetail | null>(null);
  const [billDraft, setBillDraft] = useState<BillDraft | null>(null);
  const [billSearchQuery, setBillSearchQuery] = useState('');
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

  function changeLanguage(nextLanguage: AppLanguage) {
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

  function createGroupWithMembers(name: string, members: Pick<Person, 'name' | 'avatar'>[]) {
    const trimmedName = name.trim();

    if (!trimmedName) {
      showDialog(copy.alertGroupNameNeededTitle, copy.alertGroupNameCreateBody);
      return null;
    }

    if (groupNameExists(trimmedName)) {
      showDialog(copy.alertDuplicateGroupNameTitle, copy.alertDuplicateGroupNameBody);
      return null;
    }

    const group = createGroup(trimmedName);

    for (const member of members) {
      createMember(group.id, member.name, member.avatar);
    }

    refreshGroups();
    return group.id;
  }

  function saveMember(
    groupId: string,
    { id, name, avatar }: { id?: string; name: string; avatar: string }
  ) {
    const trimmedName = name.trim();

    if (!trimmedName) {
      return copy.alertMemberNameNeededBody;
    }

    if (memberNameExists(groupId, trimmedName, id)) {
      return copy.alertDuplicateMemberNameBody;
    }

    if (id) {
      updateMemberRecord(id, groupId, trimmedName, avatar);
    } else {
      createMember(groupId, trimmedName, avatar);
    }

    refreshGroup(groupId);
    return null;
  }

  function deleteMember(memberId: string, groupId: string) {
    removeMember(memberId, groupId);
    refreshGroup(groupId);
  }

  function renameGroup(groupId: string, name: string) {
    const trimmedName = name.trim();

    if (!trimmedName) {
      showDialog(copy.alertGroupNameNeededTitle, copy.alertGroupNameSaveBody);
      return;
    }

    if (groupNameExists(trimmedName, groupId)) {
      showDialog(copy.alertDuplicateGroupNameTitle, copy.alertDuplicateGroupNameBody);
      return;
    }

    updateGroupRecord(groupId, trimmedName);
    refreshGroup(groupId);
  }

  function openBillDraft(groupId: string, billId?: string) {
    const nextDraft = buildBillDraft(groupId, billId);

    if (!nextDraft) {
      showDialog(copy.alertBillNotFoundTitle, copy.alertBillNotFoundBody);
      return false;
    }

    if (nextDraft.payments.length === 0) {
      showDialog(copy.alertAddMembersFirstTitle, copy.alertAddMembersFirstBody);
      return false;
    }

    setActiveAllocationInput(null);
    setBillDraft(nextDraft);
    return true;
  }

  // Typing a total digit by digit passes through amounts smaller than the final one.
  // Callers can pass the allocations from before typing started so those steps
  // don't clamp amounts that were set by hand.
  function updateDraftTotal(
    value: string,
    baseAllocations?: Pick<BillDraft, 'payments' | 'shares'>
  ) {
    if (!billDraft) {
      return;
    }

    const { payments, shares } = baseAllocations ?? billDraft;

    const sanitized = sanitizeAmountInput(value);
    const totalCents = parseAmountInput(sanitized);

    setBillDraft({
      ...billDraft,
      totalInput: sanitized,
      totalCents,
      payments: syncAllocationInputs(
        rebalanceAllocations(payments, totalCents),
        activeAllocationInput?.section === 'payments' ? activeAllocationInput : undefined
      ),
      shares: syncAllocationInputs(
        rebalanceAllocations(shares, totalCents),
        activeAllocationInput?.section === 'shares' ? activeAllocationInput : undefined
      ),
    });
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
      showDialog(copy.alertBillNotReadyTitle, validationError);
      return null;
    }

    saveBill(billDraft);
    refreshGroup(billDraft.groupId);
    const groupId = billDraft.groupId;
    setBillDraft(null);
    return groupId;
  }

  function confirmDeleteBill(billId: string, groupId: string, onDeleted?: () => void) {
    showDialog(copy.alertDeleteBillTitle, copy.alertDeleteBillBody, [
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
    showDialog(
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
    showDialog(copy.alertDeleteTransferTitle, copy.alertDeleteTransferBody, [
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
        activeAllocationInput,
        setBillSearchQuery,
        setBillDraft,
        changeLanguage,
        refreshGroups,
        refreshSavedGroups,
        refreshGroup,
        loadGroup,
        createGroupWithMembers,
        renameGroup,
        saveMember,
        deleteMember,
        openBillDraft,
        updateDraftTotal,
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
