import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  PanResponder,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { initializeDatabase } from './src/lib/database';
import {
  deleteBill,
  deleteGroup as deleteGroupRecord,
  buildBillDraft,
  createGroup,
  createMember,
  getGroupDetail,
  groupNameExists,
  listGroups,
  memberNameExists,
  removeMember,
  saveBill,
  updateGroup as updateGroupRecord,
  updateMember as updateMemberRecord,
} from './src/lib/repository';
import { formatDisplayDate, parseDateParts } from './src/lib/date';
import { centsToInput, formatCents, parseAmountInput, sanitizeAmountInput } from './src/lib/money';
import { rebalanceAllocations, resetAllocationsEven } from './src/lib/split';
import type { BillDetails, BillDraft, EditableAllocation, GroupDetail, GroupSummary } from './src/types';

type Route =
  | { name: 'groups' }
  | { name: 'group'; groupId: string }
  | { name: 'members'; groupId: string }
  | { name: 'bills'; groupId: string }
  | { name: 'bill-editor'; groupId: string; billId?: string; returnTo: 'group' | 'bills' };

type AllocationSectionName = 'payments' | 'shares';

const AVATAR_OPTIONS = ['🙂', '😎', '🦊', '🐼', '🐯', '🌞', '🍜', '🎧'];
const MEMBER_NAME_MAX_LENGTH = 4;

function sumIncluded(entries: EditableAllocation[]) {
  return entries.reduce((total, entry) => total + (entry.included ? entry.amountCents : 0), 0);
}

function formatMemberName(name: string) {
  return name.length > MEMBER_NAME_MAX_LENGTH
    ? `${name.slice(0, MEMBER_NAME_MAX_LENGTH)}...`
    : name;
}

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

function formatParticipants(entries: BillDetails['payments']) {
  return entries
    .filter((entry) => entry.included && entry.amountCents > 0)
    .map((entry) => `${entry.memberAvatar} ${formatMemberName(entry.memberName)} ${formatCents(entry.amountCents)}`)
    .join('  •  ');
}

function MemberAvatar({ avatar }: { avatar: string }) {
  return (
    <View style={styles.avatarBubble}>
      <Text style={styles.avatarText}>{avatar}</Text>
    </View>
  );
}

function SectionCard({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  void subtitle;

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.cardHeaderCopy}>
          <Text style={styles.cardTitle}>{title}</Text>
          {/* Future subtitle copy lives at the callsites but is intentionally hidden for now. */}
        </View>
        {action}
      </View>
      {children}
    </View>
  );
}

function AllocationSection({
  title,
  subtitle,
  entries,
  totalCents,
  onReset,
  onAddMember,
  onRemoveMember,
  onAmountChange,
  onAmountFocus,
  onAmountBlur,
}: {
  title: string;
  subtitle?: string;
  entries: EditableAllocation[];
  totalCents: number;
  onReset: () => void;
  onAddMember: (memberId: string) => void;
  onRemoveMember: (memberId: string) => void;
  onAmountChange: (memberId: string, nextValue: string) => void;
  onAmountFocus: (memberId: string) => void;
  onAmountBlur: () => void;
}) {
  void subtitle;

  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const includedEntries = entries.filter((entry) => entry.included);
  const availableEntries = entries.filter((entry) => !entry.included);

  return (
    <SectionCard
      title={title}
      action={
        <View style={styles.cardActions}>
          <Pressable onPress={onReset} style={styles.ghostButton}>
            <Text style={styles.ghostButtonLabel}>Reset even</Text>
          </Pressable>
          <Pressable
            disabled={availableEntries.length === 0}
            onPress={() => setIsPickerOpen((current) => !current)}
            style={[
              styles.iconButton,
              availableEntries.length === 0 ? styles.iconButtonDisabled : null,
            ]}
          >
            <Text style={styles.iconButtonLabel}>+</Text>
          </Pressable>
        </View>
      }
    >
      <View style={styles.inlineStatRow}>
        <Text style={styles.inlineStatLabel}>Current total</Text>
        <Text style={styles.inlineStatValue}>
          {formatCents(sumIncluded(entries))} / {formatCents(totalCents)}
        </Text>
      </View>
      {isPickerOpen ? (
        <View style={styles.selectorWrap}>
          <Text style={styles.selectorTitle}>Add people to this section</Text>
          <View style={styles.selectorChipRow}>
            {availableEntries.length === 0 ? (
              <>
                {/* Future helper copy: Everyone in the group is already included. */}
              </>
            ) : (
              availableEntries.map((entry) => (
                <Pressable
                  key={`${title}-add-${entry.memberId}`}
                  onPress={() => {
                    onAddMember(entry.memberId);
                    setIsPickerOpen(false);
                  }}
                  style={styles.selectorChip}
                >
                  <Text style={styles.selectorChipLabel}>
                    {entry.memberAvatar} {formatMemberName(entry.memberName)}
                  </Text>
                </Pressable>
              ))
            )}
          </View>
        </View>
      ) : null}
      <View style={styles.allocationList}>
        {includedEntries.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateTitle}>No one selected</Text>
            {/* Future helper copy: Use the `+` button to choose the people included in this bill section. */}
          </View>
        ) : (
          includedEntries.map((entry) => (
            <View key={`${title}-${entry.memberId}`} style={styles.allocationRow}>
              <View style={styles.memberToggle}>
                <MemberAvatar avatar={entry.memberAvatar} />
                <View style={styles.memberToggleCopy}>
                  <Text numberOfLines={1} style={styles.memberName}>
                    {formatMemberName(entry.memberName)}
                  </Text>
                  <Text style={styles.memberMeta}>{entry.isManual ? 'Manual' : 'Auto'}</Text>
                </View>
                <Pressable onPress={() => onRemoveMember(entry.memberId)} style={styles.removeButton}>
                  <Text style={styles.removeButtonLabel}>-</Text>
                </Pressable>
              </View>
              <TextInput
                editable
                keyboardType="decimal-pad"
                onBlur={onAmountBlur}
                onChangeText={(value) => onAmountChange(entry.memberId, value)}
                onFocus={() => onAmountFocus(entry.memberId)}
                style={styles.amountInput}
                value={entry.amountInput}
              />
            </View>
          ))
        )}
      </View>
    </SectionCard>
  );
}

export default function App() {
  const billMonthInputRef = useRef<TextInput | null>(null);
  const billDayInputRef = useRef<TextInput | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [route, setRoute] = useState<Route>({ name: 'groups' });
  const [groups, setGroups] = useState<GroupSummary[]>([]);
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

  function refreshGroups() {
    setGroups(listGroups());
  }

  function refreshGroup(groupId: string) {
    setGroupDetail(getGroupDetail(groupId));
    refreshGroups();
  }

  function resetMemberForm() {
    setMemberName('');
    setMemberAvatar(AVATAR_OPTIONS[0]);
    setEditingMemberId(null);
  }

  useEffect(() => {
    initializeDatabase();
    refreshGroups();
    setIsReady(true);
  }, []);

  useEffect(() => {
    if (route.name === 'groups') {
      setGroupDetail(null);
      refreshGroups();
      return;
    }

    refreshGroup(route.groupId);
  }, [route]);

  useEffect(() => {
    if (route.name !== 'bill-editor') {
      setActiveAllocationInput(null);
    }
  }, [route.name]);

  useEffect(() => {
    if (route.name !== 'members') {
      resetMemberForm();
    }
  }, [route.name]);

  useEffect(() => {
    if (route.name !== 'bills') {
      setBillSearchQuery('');
    }
  }, [route.name]);

  useEffect(() => {
    if (route.name === 'groups') {
      setGroupNameInput('');
      return;
    }

    setGroupNameInput(groupDetail?.group.name ?? '');
  }, [route.name, groupDetail?.group.id, groupDetail?.group.name]);

  function handleBackNavigation() {
    setBillDraft(null);

    if (route.name === 'group') {
      setRoute({ name: 'groups' });
      return;
    }

    if (route.name === 'members' || route.name === 'bills') {
      setRoute({ name: 'group', groupId: route.groupId });
      return;
    }

    if (route.name === 'bill-editor') {
      if (route.returnTo === 'bills') {
        setRoute({ name: 'bills', groupId: route.groupId });
        return;
      }

      setRoute({ name: 'group', groupId: route.groupId });
    }
  }

  const swipeBackResponder = PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, gestureState) => {
      if (route.name === 'groups') {
        return false;
      }

      return gestureState.dx > 12 && Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.5;
    },
    onPanResponderRelease: (_, gestureState) => {
      if (gestureState.dx > 70 && Math.abs(gestureState.dy) < 60) {
        handleBackNavigation();
      }
    },
  });

  function handleCreateGroup() {
    const trimmedName = newGroupName.trim();

    if (!trimmedName) {
      Alert.alert('Group name needed', 'Give the group a name before creating it.');
      return;
    }

    if (groupNameExists(trimmedName)) {
      Alert.alert(
        'Duplicate group name',
        'A group with this name already exists. Please choose a different name.'
      );
      return;
    }

    const group = createGroup(trimmedName);
    setNewGroupName('');
    refreshGroups();
    setRoute({ name: 'group', groupId: group.id });
  }

  function handleAddMember() {
    if (route.name !== 'members' || !groupDetail) {
      return;
    }

    const trimmedName = memberName.trim();

    if (!trimmedName) {
      Alert.alert('Member name needed', 'Add a name so this person can appear in bills.');
      return;
    }

    const hasDuplicateName = memberNameExists(
      groupDetail.group.id,
      trimmedName,
      editingMemberId ?? undefined
    );

    if (hasDuplicateName) {
      Alert.alert(
        'Duplicate member name',
        'This group already has a member with that username. Please choose a different name.'
      );
      return;
    }

    if (editingMemberId) {
      updateMemberRecord(editingMemberId, groupDetail.group.id, trimmedName, memberAvatar);
    } else {
      createMember(groupDetail.group.id, trimmedName, memberAvatar);
    }

    resetMemberForm();
    refreshGroup(groupDetail.group.id);
  }

  function handleStartEditMember(memberId: string, name: string, avatar: string) {
    setEditingMemberId(memberId);
    setMemberName(name);
    setMemberAvatar(avatar);
  }

  function handleUpdateGroupName() {
    if (!groupDetail) {
      return;
    }

    const trimmedName = groupNameInput.trim();

    if (!trimmedName) {
      Alert.alert('Group name needed', 'Give the group a name before saving it.');
      return;
    }

    if (trimmedName === groupDetail.group.name) {
      return;
    }

    if (groupNameExists(trimmedName, groupDetail.group.id)) {
      Alert.alert(
        'Duplicate group name',
        'A group with this name already exists. Please choose a different name.'
      );
      return;
    }

    updateGroupRecord(groupDetail.group.id, trimmedName);
    refreshGroup(groupDetail.group.id);
  }

  function openBillEditor(billId?: string) {
    if (route.name === 'groups' || route.name === 'bill-editor' || !groupDetail) {
      return;
    }

    if (groupDetail.members.length === 0) {
      Alert.alert('Add members first', 'Bills need at least one group member.');
      return;
    }

    const nextDraft = buildBillDraft(groupDetail.group.id, billId);

    if (!nextDraft) {
      Alert.alert('Bill not found', 'That bill could not be loaded.');
      return;
    }

    setActiveAllocationInput(null);
    setBillDraft(nextDraft);
    setRoute({
      name: 'bill-editor',
      groupId: groupDetail.group.id,
      billId,
      returnTo: route.name === 'bills' ? 'bills' : 'group',
    });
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
      return;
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

    if (part === 'year' && sanitized.length === 4) {
      billMonthInputRef.current?.focus();
    }

    if (part === 'month' && sanitized.length === 2) {
      billDayInputRef.current?.focus();
    }
  }

  function updateAllocationSection(
    section: AllocationSectionName,
    memberId: string,
    transform: (entries: EditableAllocation[]) => EditableAllocation[]
  ) {
    if (!billDraft) {
      return;
    }

    const nextEntries = transform(billDraft[section]);
    setBillDraft({
      ...billDraft,
      [section]: syncAllocationInputs(
        nextEntries,
        activeAllocationInput?.section === section ? activeAllocationInput : undefined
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

    if (activeAllocationInput?.section === section && activeAllocationInput.memberId === memberId) {
      setActiveAllocationInput(null);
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
      memberId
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

  function validateDraft(draft: BillDraft) {
    if (!draft.name.trim()) {
      return 'Bill name is required.';
    }

    if (draft.totalCents <= 0) {
      return 'Total amount must be greater than zero.';
    }

    if (!parseDateParts(draft.billYearInput, draft.billMonthInput, draft.billDayInput)) {
      return 'Bill date must include a valid year, month, and day.';
    }

    const paymentCount = draft.payments.filter((entry) => entry.included).length;
    const shareCount = draft.shares.filter((entry) => entry.included).length;

    if (paymentCount === 0 || shareCount === 0) {
      return 'Bills need at least one payer and one participant.';
    }

    if (sumIncluded(draft.payments) !== draft.totalCents) {
      return 'Payer amounts must add up to the total bill.';
    }

    if (sumIncluded(draft.shares) !== draft.totalCents) {
      return 'Participant shares must add up to the total bill.';
    }

    return null;
  }

  function handleSaveBill() {
    if (!billDraft) {
      return;
    }

    const validationError = validateDraft(billDraft);

    if (validationError) {
      Alert.alert('Bill not ready', validationError);
      return;
    }

    saveBill(billDraft);
    refreshGroup(billDraft.groupId);
    setRoute({ name: 'bills', groupId: billDraft.groupId });
    setBillDraft(null);
  }

  function handleDeleteBill(billId: string, returnToBills = false) {
    if (!groupDetail) {
      return;
    }

    Alert.alert('Delete this bill?', 'This removes the bill and its splits from the group.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteBill(billId, groupDetail.group.id);
          refreshGroup(groupDetail.group.id);

          if (returnToBills) {
            setBillDraft(null);
            setRoute({ name: 'bills', groupId: groupDetail.group.id });
          }
        },
      },
    ]);
  }

  function handleDeleteGroup(groupId: string, groupName: string) {
    Alert.alert(
      'Delete this group?',
      `This will permanently remove ${groupName}, its members, and every bill in it.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteGroupRecord(groupId);
            setBillDraft(null);
            setRoute({ name: 'groups' });
            refreshGroups();
          },
        },
      ]
    );
  }

  function isMemberInAnyBill(memberId: string) {
    if (!groupDetail) {
      return false;
    }

    return groupDetail.bills.some(
      (bill) =>
        bill.payments.some((entry) => entry.memberId === memberId && entry.included) ||
        bill.shares.some((entry) => entry.memberId === memberId && entry.included)
    );
  }

  function handleRemoveMember(memberId: string, memberName: string) {
    if (!groupDetail) {
      return;
    }

    if (isMemberInAnyBill(memberId)) {
      Alert.alert(
        'Member cannot be removed',
        `${memberName} is still included in at least one bill. Remove them from those bills first.`
      );
      return;
    }

    Alert.alert(
      'Remove this member?',
      `${memberName} will be removed from the group.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            const wasRemoved = removeMember(memberId, groupDetail.group.id);

            if (!wasRemoved) {
              Alert.alert(
                'Member cannot be removed',
                `${memberName} is still included in at least one bill. Remove them from those bills first.`
              );
              return;
            }

            if (editingMemberId === memberId) {
              resetMemberForm();
            }
            refreshGroup(groupDetail.group.id);
          },
        },
      ]
    );
  }

  if (!isReady) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingWrap}>
          <Text style={styles.loadingTitle}>Preparing Splitmate...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const activeGroupId = route.name === 'groups' ? null : route.groupId;
  const activeGroupName = groupDetail?.group.name ?? groups.find((group) => group.id === activeGroupId)?.name;
  const normalizedBillSearchQuery = billSearchQuery.trim().toLocaleLowerCase();
  const filteredBills =
    route.name === 'bills' && groupDetail
      ? groupDetail.bills.filter((bill) => {
          if (!normalizedBillSearchQuery) {
            return true;
          }

          const participantText = bill.payments
            .filter((entry) => entry.included)
            .map((entry) => entry.memberName)
            .join(' ');

          return `${bill.name} ${participantText}`
            .concat(` ${formatDisplayDate(bill.billDate)}`)
            .toLocaleLowerCase()
            .includes(normalizedBillSearchQuery);
        })
      : [];
  const headerTitle =
    route.name === 'groups'
      ? 'Splitmate'
      : route.name === 'group'
        ? activeGroupName
        : route.name === 'members'
          ? activeGroupName ?? 'Members'
          : route.name === 'bills'
            ? activeGroupName ?? 'Bills'
            : billDraft?.billId
            ? billDraft.name.trim() || 'Edit bill'
              : 'New bill';
  const canGoBack = route.name !== 'groups';
  /*
  const heroSubtitle =
    route.name === 'groups'
      ? 'Create groups, add friends, record bills, and settle up without accounts or internet.'
      : route.name === 'group'
        ? 'Settle balances first, then jump into members or bills without scrolling through everything.'
        : route.name === 'members'
          ? 'Add people, edit names and avatars, and remove anyone who is not used in a bill yet.'
          : route.name === 'bills'
            ? 'Create and manage bills in one place while payments and shares stay exactly balanced.'
            : 'Payments and shares rebalance automatically so totals always stay exact.';
  */

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={styles.appHeader}>
        <View style={styles.headerSide}>
          {canGoBack ? (
            <Pressable onPress={handleBackNavigation} style={styles.backButton}>
              <Text style={styles.backButtonLabel}>{'<'}</Text>
            </Pressable>
          ) : null}
        </View>
        <Text ellipsizeMode="tail" numberOfLines={1} style={styles.headerTitle}>
          {headerTitle}
        </Text>
        <View style={styles.headerSide} />
      </View>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        {...swipeBackResponder.panHandlers}
        style={styles.keyboardArea}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          {route.name === 'groups' ? (
            <>
              {/* Future subtitle: Start with the friend group you want to split expenses with. */}
              <SectionCard
                title="Create a group"
              >
                <TextInput
                  onChangeText={setNewGroupName}
                  placeholder="Group name"
                  placeholderTextColor="#9b8f7b"
                  style={styles.textInput}
                  value={newGroupName}
                />
                <Pressable onPress={handleCreateGroup} style={styles.primaryButton}>
                  <Text style={styles.primaryButtonLabel}>Create group</Text>
                </Pressable>
              </SectionCard>

              {/* Future subtitle:
                 groups.length === 0
                   ? 'No groups yet. Create the first one above.'
                   : 'Everything here lives on this phone for now.'
              */}
              <SectionCard title="Your groups">
                <View style={styles.groupList}>
                  {groups.length === 0 ? (
                    <View style={styles.emptyState}>
                      <Text style={styles.emptyStateTitle}>Nothing yet</Text>
                      {/* Future helper copy: Your first group will unlock members, bills, and settlement suggestions. */}
                    </View>
                  ) : (
                    groups.map((group) => (
                      <Pressable
                        key={group.id}
                        onPress={() => setRoute({ name: 'group', groupId: group.id })}
                        style={styles.groupCard}
                      >
                        <View style={styles.groupCardTop}>
                          <Text style={styles.groupCardTitle}>{group.name}</Text>
                          <Text style={styles.groupCardAmount}>{formatCents(group.totalCents)}</Text>
                        </View>
                        <Text style={styles.groupCardMeta}>
                          {group.memberCount} members • {group.billCount} bills
                        </Text>
                      </Pressable>
                    ))
                  )}
                </View>
              </SectionCard>
            </>
          ) : null}

          {route.name === 'group' && groupDetail ? (
            <>
              <View style={styles.statsRow}>
                <Pressable
                  onPress={() => setRoute({ name: 'members', groupId: groupDetail.group.id })}
                  style={styles.statTile}
                >
                  <Text style={styles.statValue}>{groupDetail.members.length}</Text>
                  <Text style={styles.statLabel}>Members</Text>
                </Pressable>
                <Pressable
                  onPress={() => setRoute({ name: 'bills', groupId: groupDetail.group.id })}
                  style={styles.statTile}
                >
                  <Text style={styles.statValue}>{groupDetail.bills.length}</Text>
                  <Text style={styles.statLabel}>Bills</Text>
                </Pressable>
                <View style={styles.statTile}>
                  <Text style={styles.statValue}>{formatCents(groupDetail.bills.reduce((sum, bill) => sum + bill.totalCents, 0))}</Text>
                  <Text style={styles.statLabel}>Tracked</Text>
                </View>
              </View>

              {/* Future subtitle: This is the minimized transfer plan based on every bill in the group. */}
              <SectionCard
                title="Settle up"
                action={
                  groupDetail.transfers.length === 0 ? null : (
                    <View style={styles.badge}>
                      <Text style={styles.badgeLabel}>{groupDetail.transfers.length} transfers</Text>
                    </View>
                  )
                }
              >
                {groupDetail.transfers.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Text style={styles.emptyStateTitle}>All settled</Text>
                    {/* Future helper copy: Once bills are added, Splitmate will suggest the smallest set of transfers it can find. */}
                  </View>
                ) : (
                  <View style={styles.transferList}>
                    {groupDetail.transfers.map((transfer) => (
                      <View key={`${transfer.fromMemberId}-${transfer.toMemberId}`} style={styles.transferRow}>
                        <Text style={styles.transferText}>
                          {transfer.fromMemberAvatar} {formatMemberName(transfer.fromMemberName)} sends{' '}
                          {transfer.toMemberAvatar} {formatMemberName(transfer.toMemberName)}
                        </Text>
                        <Text style={styles.transferAmount}>{formatCents(transfer.amountCents)}</Text>
                      </View>
                    ))}
                  </View>
                )}
                <View style={styles.balanceList}>
                  {groupDetail.balances.map((balance) => (
                    <View key={balance.memberId} style={styles.balanceRow}>
                      <Text style={styles.balanceLabel}>
                        {balance.memberAvatar} {formatMemberName(balance.memberName)}
                      </Text>
                      <Text
                        style={[
                          styles.balanceAmount,
                          balance.netCents >= 0 ? styles.balancePositive : styles.balanceNegative,
                        ]}
                      >
                        {balance.netCents >= 0 ? 'Receives ' : 'Sends '}
                        {formatCents(Math.abs(balance.netCents))}
                      </Text>
                    </View>
                  ))}
                </View>
              </SectionCard>

              {/* Future subtitle: Delete the whole group if you no longer need it on this device. */}
              <SectionCard title="Group settings">
                <TextInput
                  onChangeText={setGroupNameInput}
                  placeholder="Group name"
                  placeholderTextColor="#9b8f7b"
                  style={styles.textInput}
                  value={groupNameInput}
                />
                <Pressable onPress={handleUpdateGroupName} style={styles.primaryButton}>
                  <Text style={styles.primaryButtonLabel}>Save group name</Text>
                </Pressable>
                <Pressable
                  onPress={() => handleDeleteGroup(groupDetail.group.id, groupDetail.group.name)}
                  style={styles.dangerButton}
                >
                  <Text style={styles.dangerButtonLabel}>Delete group</Text>
                </Pressable>
              </SectionCard>
            </>
          ) : null}

          {route.name === 'members' && groupDetail ? (
            <>
              {/* Future subtitle: Pick an avatar and add everyone who belongs in the group. */}
              <SectionCard title="Members">
                <View style={styles.memberInputRow}>
                  <TextInput
                    onChangeText={setMemberName}
                    placeholder="Member name"
                    placeholderTextColor="#9b8f7b"
                    style={[styles.textInput, styles.memberNameInput]}
                    value={memberName}
                  />
                  <View style={styles.avatarPicker}>
                    {AVATAR_OPTIONS.map((avatar) => (
                      <Pressable
                        key={avatar}
                        onPress={() => setMemberAvatar(avatar)}
                        style={[
                          styles.avatarChoice,
                          memberAvatar === avatar ? styles.avatarChoiceActive : null,
                        ]}
                      >
                        <Text style={styles.avatarChoiceLabel}>{avatar}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
                <View style={styles.memberFormActions}>
                  <Pressable onPress={handleAddMember} style={[styles.primaryButton, styles.memberPrimaryButton]}>
                    <Text style={styles.primaryButtonLabel}>
                      {editingMemberId ? 'Save member' : 'Add member'}
                    </Text>
                  </Pressable>
                  {editingMemberId ? (
                    <Pressable onPress={resetMemberForm} style={styles.secondaryActionButton}>
                      <Text style={styles.secondaryActionButtonLabel}>Cancel</Text>
                    </Pressable>
                  ) : null}
                </View>
                <View style={styles.memberChipRow}>
                  {groupDetail.members.length === 0 ? (
                    <View style={styles.emptyState}>
                      <Text style={styles.emptyStateTitle}>No members yet</Text>
                      {/* Future helper copy: Add the people in this group before you start creating bills. */}
                    </View>
                  ) : (
                    groupDetail.members.map((member) => (
                      <View key={member.id} style={styles.memberChip}>
                        <Pressable
                          onPress={() => handleStartEditMember(member.id, member.name, member.avatar)}
                          style={styles.memberChipCopy}
                        >
                          <Text style={styles.memberChipAvatar}>{member.avatar}</Text>
                          <Text numberOfLines={1} style={styles.memberChipLabel}>
                            {formatMemberName(member.name)}
                          </Text>
                        </Pressable>
                        <Pressable
                          disabled={isMemberInAnyBill(member.id)}
                          onPress={() => handleRemoveMember(member.id, member.name)}
                          style={[
                            styles.memberChipRemove,
                            isMemberInAnyBill(member.id) ? styles.memberChipRemoveDisabled : null,
                          ]}
                        >
                          <Text style={styles.memberChipRemoveLabel}>-</Text>
                        </Pressable>
                      </View>
                    ))
                  )}
                </View>
              </SectionCard>
            </>
          ) : null}

          {route.name === 'bills' && groupDetail ? (
            <>
              {/* Future subtitle: Each bill stores who paid, who shares it, and keeps both sides exactly balanced. */}
              <SectionCard
                title="Bills"
                action={
                  <Pressable onPress={() => openBillEditor()} style={styles.ghostButton}>
                    <Text style={styles.ghostButtonLabel}>New bill</Text>
                  </Pressable>
                }
              >
                <TextInput
                  onChangeText={setBillSearchQuery}
                  placeholder="Search bills"
                  placeholderTextColor="#9b8f7b"
                  style={styles.textInput}
                  value={billSearchQuery}
                />
                {groupDetail.bills.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Text style={styles.emptyStateTitle}>No bills yet</Text>
                    {/* Future helper copy: Create the first bill to see balances and settlement suggestions update instantly. */}
                  </View>
                ) : filteredBills.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Text style={styles.emptyStateTitle}>No matching bills</Text>
                    {/* Future helper copy: Try a different bill name or participant search. */}
                  </View>
                ) : (
                  <View style={styles.billList}>
                    {filteredBills.map((bill) => (
                      <Pressable
                        key={bill.id}
                        onPress={() => openBillEditor(bill.id)}
                        style={styles.billCard}
                      >
                        <View style={styles.billCardTop}>
                          <View style={styles.billCopy}>
                            <Text ellipsizeMode="tail" numberOfLines={1} style={styles.billTitle}>
                              {bill.name}
                            </Text>
                            <Text style={styles.billSubtitle}>{formatDisplayDate(bill.billDate)}</Text>
                          </View>
                          <Text style={styles.billAmount}>{formatCents(bill.totalCents)}</Text>
                        </View>
                      </Pressable>
                    ))}
                  </View>
                )}
              </SectionCard>
            </>
          ) : null}

          {route.name === 'bill-editor' && billDraft ? (
            <>
              {/* Future subtitle: Start with the name and total. The app keeps the rest balanced from there. */}
              <SectionCard
                title="Bill basics"
              >
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldHint}>Name</Text>
                  <TextInput
                    onChangeText={(value) => setBillDraft({ ...billDraft, name: value })}
                    placeholder="Bill name"
                    placeholderTextColor="#9b8f7b"
                    style={styles.textInput}
                    value={billDraft.name}
                  />
                </View>
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldHint}>Total</Text>
                  <TextInput
                    keyboardType="decimal-pad"
                    onChangeText={updateDraftTotal}
                    placeholder="0.00"
                    placeholderTextColor="#9b8f7b"
                    style={styles.textInput}
                    value={billDraft.totalInput}
                  />
                </View>
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldHint}>Date</Text>
                  <View style={styles.dateInputRow}>
                    <TextInput
                      keyboardType="number-pad"
                      maxLength={4}
                      onChangeText={(value) => updateDraftDatePart('year', value)}
                      placeholder="YYYY"
                      placeholderTextColor="#9b8f7b"
                      style={[styles.textInput, styles.dateYearInput]}
                      value={billDraft.billYearInput}
                    />
                    <TextInput
                      keyboardType="number-pad"
                      maxLength={2}
                      onChangeText={(value) => updateDraftDatePart('month', value)}
                      placeholder="MM"
                      placeholderTextColor="#9b8f7b"
                      ref={billMonthInputRef}
                      style={[styles.textInput, styles.dateShortInput]}
                      value={billDraft.billMonthInput}
                    />
                    <TextInput
                      keyboardType="number-pad"
                      maxLength={2}
                      onChangeText={(value) => updateDraftDatePart('day', value)}
                      placeholder="DD"
                      placeholderTextColor="#9b8f7b"
                      ref={billDayInputRef}
                      style={[styles.textInput, styles.dateShortInput]}
                      value={billDraft.billDayInput}
                    />
                  </View>
                </View>
              </SectionCard>

              {/* Future subtitle: Add only the people who paid this bill. Selected payers split evenly by default. */}
              <AllocationSection
                entries={billDraft.payments}
                onAddMember={(memberId) => addAllocationMember('payments', memberId)}
                onAmountChange={(memberId, nextValue) => updateAllocationAmount('payments', memberId, nextValue)}
                onAmountBlur={() => handleAllocationBlur('payments')}
                onAmountFocus={(memberId) => handleAllocationFocus('payments', memberId)}
                onRemoveMember={(memberId) => removeAllocationMember('payments', memberId)}
                onReset={() => resetSectionEven('payments')}
                title="Who paid"
                totalCents={billDraft.totalCents}
              />

              {/* Future subtitle: Choose only the people sharing this bill. Their shares rebalance automatically. */}
              <AllocationSection
                entries={billDraft.shares}
                onAddMember={(memberId) => addAllocationMember('shares', memberId)}
                onAmountChange={(memberId, nextValue) => updateAllocationAmount('shares', memberId, nextValue)}
                onAmountBlur={() => handleAllocationBlur('shares')}
                onAmountFocus={(memberId) => handleAllocationFocus('shares', memberId)}
                onRemoveMember={(memberId) => removeAllocationMember('shares', memberId)}
                onReset={() => resetSectionEven('shares')}
                title="Who shares"
                totalCents={billDraft.totalCents}
              />

              {/* Future subtitle: Both sections must match the bill total exactly. */}
              <SectionCard
                title="Ready to save?"
              >
                <View style={styles.inlineStatRow}>
                  <Text style={styles.inlineStatLabel}>Payments total</Text>
                  <Text style={styles.inlineStatValue}>{formatCents(sumIncluded(billDraft.payments))}</Text>
                </View>
                <View style={styles.inlineStatRow}>
                  <Text style={styles.inlineStatLabel}>Shares total</Text>
                  <Text style={styles.inlineStatValue}>{formatCents(sumIncluded(billDraft.shares))}</Text>
                </View>
                <Pressable onPress={handleSaveBill} style={styles.primaryButton}>
                  <Text style={styles.primaryButtonLabel}>{billDraft.billId ? 'Save bill' : 'Create bill'}</Text>
                </Pressable>
              </SectionCard>

              {billDraft.billId ? (
                <SectionCard title="Bill settings">
                  <Pressable
                    onPress={() => handleDeleteBill(billDraft.billId!, true)}
                    style={styles.dangerButton}
                  >
                    <Text style={styles.dangerButtonLabel}>Delete bill</Text>
                  </Pressable>
                </SectionCard>
              ) : null}
            </>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fffaf3',
  },
  keyboardArea: {
    backgroundColor: '#f6efe2',
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 48,
    gap: 16,
  },
  appHeader: {
    alignItems: 'center',
    backgroundColor: '#fffaf3',
    borderBottomColor: '#eadcca',
    borderBottomWidth: 1,
    flexDirection: 'row',
    minHeight: 56,
    paddingHorizontal: 16,
  },
  headerSide: {
    alignItems: 'flex-start',
    width: 48,
  },
  backButton: {
    alignItems: 'center',
    backgroundColor: '#f8f1e7',
    borderRadius: 999,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  backButtonLabel: {
    color: '#1f3a5f',
    fontSize: 24,
    fontWeight: '800',
    lineHeight: 28,
  },
  headerTitle: {
    color: '#1f2a36',
    flex: 1,
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#fffaf3',
    borderRadius: 24,
    padding: 18,
    gap: 14,
    shadowColor: '#1f3a5f',
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  cardHeaderCopy: {
    flex: 1,
    gap: 4,
  },
  cardTitle: {
    color: '#1f2a36',
    fontSize: 20,
    fontWeight: '800',
  },
  cardSubtitle: {
    color: '#716657',
    fontSize: 14,
    lineHeight: 20,
  },
  textInput: {
    backgroundColor: '#f8f1e7',
    borderColor: '#eadcca',
    borderRadius: 16,
    borderWidth: 1,
    color: '#1f2a36',
    fontSize: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  fieldGroup: {
    gap: 8,
  },
  fieldHint: {
    color: '#6f6456',
    fontSize: 13,
    fontWeight: '700',
  },
  dateInputRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dateYearInput: {
    flex: 1.35,
  },
  dateShortInput: {
    flex: 1,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: '#d96b43',
    borderRadius: 18,
    paddingVertical: 14,
  },
  memberPrimaryButton: {
    minWidth: 132,
    paddingHorizontal: 20,
  },
  primaryButtonLabel: {
    color: '#fffaf3',
    fontSize: 16,
    fontWeight: '800',
  },
  dangerButton: {
    alignItems: 'center',
    backgroundColor: '#a64034',
    borderRadius: 18,
    paddingVertical: 14,
  },
  dangerButtonLabel: {
    color: '#fffaf3',
    fontSize: 16,
    fontWeight: '800',
  },
  ghostButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#f1e5d5',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  ghostButtonLabel: {
    color: '#7e512f',
    fontSize: 13,
    fontWeight: '800',
  },
  cardActions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  iconButton: {
    alignItems: 'center',
    backgroundColor: '#1f3a5f',
    borderRadius: 999,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  iconButtonDisabled: {
    backgroundColor: '#cbbfad',
  },
  iconButtonLabel: {
    color: '#fffaf3',
    fontSize: 20,
    fontWeight: '800',
    lineHeight: 22,
  },
  groupList: {
    gap: 12,
  },
  groupCard: {
    backgroundColor: '#f8f1e7',
    borderRadius: 20,
    padding: 16,
    gap: 8,
  },
  groupCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  groupCardTitle: {
    color: '#1f2a36',
    flex: 1,
    fontSize: 18,
    fontWeight: '800',
  },
  groupCardAmount: {
    color: '#d96b43',
    fontSize: 16,
    fontWeight: '800',
  },
  groupCardMeta: {
    color: '#6f6456',
    fontSize: 14,
  },
  emptyState: {
    backgroundColor: '#f8f1e7',
    borderRadius: 18,
    padding: 16,
    gap: 6,
  },
  emptyStateTitle: {
    color: '#1f2a36',
    fontSize: 16,
    fontWeight: '800',
  },
  emptyStateText: {
    color: '#6f6456',
    fontSize: 14,
    lineHeight: 20,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statTile: {
    backgroundColor: '#ffe2c7',
    borderRadius: 22,
    flex: 1,
    gap: 4,
    padding: 16,
  },
  statValue: {
    color: '#2a3140',
    fontSize: 18,
    fontWeight: '800',
  },
  statLabel: {
    color: '#7c624c',
    fontSize: 13,
    fontWeight: '700',
  },
  memberInputRow: {
    gap: 12,
  },
  memberFormActions: {
    flexDirection: 'row',
    gap: 10,
  },
  memberNameInput: {
    width: '100%',
  },
  avatarPicker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  avatarChoice: {
    backgroundColor: '#f1e5d5',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  avatarChoiceActive: {
    backgroundColor: '#1f3a5f',
  },
  avatarChoiceLabel: {
    fontSize: 20,
  },
  memberChipRow: {
    flexDirection: 'column',
    gap: 10,
  },
  memberChip: {
    alignItems: 'center',
    backgroundColor: '#f8f1e7',
    borderRadius: 18,
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'space-between',
    minHeight: 52,
    paddingHorizontal: 14,
    paddingVertical: 12,
    width: '100%',
  },
  memberChipCopy: {
    alignItems: 'center',
    flexDirection: 'row',
    flex: 1,
    gap: 10,
    minWidth: 0,
  },
  memberChipAvatar: {
    fontSize: 22,
  },
  memberChipLabel: {
    color: '#2a3140',
    flexShrink: 1,
    fontSize: 15,
    fontWeight: '700',
  },
  memberChipRemove: {
    alignItems: 'center',
    backgroundColor: '#efe3d3',
    borderRadius: 999,
    flexShrink: 0,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  memberChipRemoveDisabled: {
    backgroundColor: '#d8cec0',
  },
  memberChipRemoveLabel: {
    color: '#7e512f',
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 16,
  },
  secondaryActionButton: {
    alignItems: 'center',
    backgroundColor: '#efe3d3',
    borderRadius: 18,
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  secondaryActionButtonLabel: {
    color: '#68462e',
    fontSize: 15,
    fontWeight: '800',
  },
  badge: {
    backgroundColor: '#dff2ed',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  badgeLabel: {
    color: '#24584d',
    fontSize: 12,
    fontWeight: '800',
  },
  transferList: {
    gap: 10,
  },
  transferRow: {
    alignItems: 'center',
    backgroundColor: '#f8f1e7',
    borderRadius: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  transferText: {
    color: '#2a3140',
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
  },
  transferAmount: {
    color: '#d96b43',
    fontSize: 15,
    fontWeight: '800',
  },
  balanceList: {
    gap: 10,
  },
  balanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  balanceLabel: {
    color: '#2a3140',
    fontSize: 14,
    fontWeight: '700',
  },
  balanceAmount: {
    fontSize: 14,
    fontWeight: '800',
  },
  balancePositive: {
    color: '#24584d',
  },
  balanceNegative: {
    color: '#9d4728',
  },
  billList: {
    gap: 12,
  },
  billCard: {
    backgroundColor: '#f8f1e7',
    borderRadius: 18,
    gap: 8,
    padding: 16,
  },
  billCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  billCopy: {
    flex: 1,
    gap: 4,
  },
  billTitle: {
    color: '#1f2a36',
    fontSize: 17,
    fontWeight: '800',
  },
  billSubtitle: {
    color: '#716657',
    fontSize: 13,
    lineHeight: 18,
  },
  billAmount: {
    color: '#d96b43',
    fontSize: 16,
    fontWeight: '800',
  },
  billMeta: {
    color: '#716657',
    fontSize: 13,
  },
  inlineStatRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  inlineStatLabel: {
    color: '#6f6456',
    fontSize: 14,
  },
  inlineStatValue: {
    color: '#1f2a36',
    fontSize: 14,
    fontWeight: '800',
  },
  allocationList: {
    gap: 12,
  },
  selectorWrap: {
    backgroundColor: '#f8f1e7',
    borderRadius: 18,
    gap: 10,
    padding: 14,
  },
  selectorTitle: {
    color: '#2a3140',
    fontSize: 14,
    fontWeight: '800',
  },
  selectorChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  selectorChip: {
    backgroundColor: '#efe3d3',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  selectorChipLabel: {
    color: '#68462e',
    fontSize: 13,
    fontWeight: '700',
  },
  selectorEmpty: {
    color: '#6f6456',
    fontSize: 13,
    lineHeight: 18,
  },
  allocationRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  memberToggle: {
    alignItems: 'center',
    backgroundColor: '#f8f1e7',
    borderRadius: 18,
    flex: 1,
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  avatarBubble: {
    alignItems: 'center',
    backgroundColor: '#ffe2c7',
    borderRadius: 14,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  avatarText: {
    fontSize: 18,
  },
  memberToggleCopy: {
    flex: 1,
    gap: 2,
  },
  memberName: {
    color: '#1f2a36',
    fontSize: 14,
    fontWeight: '800',
  },
  memberMeta: {
    color: '#726556',
    fontSize: 12,
  },
  removeButton: {
    alignItems: 'center',
    backgroundColor: '#efe3d3',
    borderRadius: 999,
    height: 30,
    justifyContent: 'center',
    width: 30,
  },
  removeButtonLabel: {
    color: '#7e512f',
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 18,
  },
  amountInput: {
    backgroundColor: '#fffaf3',
    borderColor: '#eadcca',
    borderRadius: 16,
    borderWidth: 1,
    color: '#1f2a36',
    fontSize: 15,
    minWidth: 96,
    paddingHorizontal: 12,
    paddingVertical: 12,
    textAlign: 'right',
  },
  amountInputDisabled: {
    color: '#b5a79a',
  },
  loadingWrap: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  loadingTitle: {
    color: '#1f2a36',
    fontSize: 18,
    fontWeight: '800',
  },
});
