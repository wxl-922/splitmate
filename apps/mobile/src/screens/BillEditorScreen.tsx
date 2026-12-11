import Ionicons from '@expo/vector-icons/Ionicons';
import type { StackScreenProps } from '@react-navigation/stack';
import { useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AmountKeypad } from '../components/AmountKeypad';
import { CalendarModal } from '../components/CalendarModal';
import { HeaderIconButton } from '../components/HeaderIconButton';
import { MemberAmountGrid } from '../components/MemberAmountGrid';
import { SegmentedControl } from '../components/SegmentedControl';
import { formatDisplayDate } from '../lib/date';
import { applyKeypadKey, type KeypadKey } from '../lib/keypad';
import { formatCents } from '../lib/money';
import type { RootStackParamList } from '../navigation/types';
import { useSplitmate } from '../state/SplitmateProvider';
import { useColors } from '../state/ThemeProvider';
import type { BillDraft, EditableAllocation } from '../types';
import { sumIncluded } from '../utils/display';
import { useStyles } from './BillEditorScreen.styles';

type BillEditorScreenProps = StackScreenProps<RootStackParamList, 'BillEditor'>;

// Keeps the total, the members and the keypad on screen together without scrolling.
function getLayout(usableHeight: number) {
  if (usableHeight >= 790) {
    return { keyHeight: 56, saveHeight: 54, totalFontSize: 64, maxRows: 2 as const };
  }

  if (usableHeight >= 700) {
    return { keyHeight: 44, saveHeight: 54, totalFontSize: 52, maxRows: 2 as const };
  }

  return { keyHeight: 40, saveHeight: 46, totalFontSize: 44, maxRows: 1 as const };
}

export function BillEditorScreen({ navigation, route }: BillEditorScreenProps) {
  const colors = useColors();
  const styles = useStyles();
  const [section, setSection] = useState<'payments' | 'shares'>('payments');
  const [isDateOpen, setIsDateOpen] = useState(false);
  // The first digit after picking an amount replaces it instead of extending it.
  const [replaceOnNextKey, setReplaceOnNextKey] = useState(true);
  const allocationsBeforeTotalEdit = useRef<Pick<BillDraft, 'payments' | 'shares'> | null>(null);
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const layout = getLayout(height - insets.top - insets.bottom);
  const {
    billDraft,
    activeAllocationInput,
    setBillDraft,
    updateDraftTotal,
    addAllocationMember,
    updateAllocationAmount,
    handleAllocationBlur,
    handleAllocationFocus,
    removeAllocationMember,
    resetSectionEven,
    saveCurrentBill,
    confirmDeleteBill,
    language,
    copy,
  } = useSplitmate();
  const { groupId, memberId, memberName, returnTo } = route.params;

  useEffect(() => {
    return navigation.addListener('beforeRemove', () => {
      setBillDraft(null);
    });
  }, [navigation]);

  function goAfterSave() {
    const savedGroupId = saveCurrentBill();

    if (savedGroupId) {
      if (returnTo === 'member' && memberId && memberName) {
        navigation.popTo('MemberDetail', {
          groupId: savedGroupId,
          memberId,
          memberName,
        });
        return;
      }

      if (returnTo === 'bills') {
        navigation.popTo('Bills', { groupId: savedGroupId });
        return;
      }

      navigation.popTo('GroupDetail', { groupId: savedGroupId });
    }
  }

  function goAfterDelete() {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }

    if (returnTo === 'member' && memberId && memberName) {
      navigation.navigate('MemberDetail', { groupId, memberId, memberName });
      return;
    }

    if (returnTo === 'bills') {
      navigation.navigate('Bills', { groupId });
      return;
    }

    navigation.navigate('GroupDetail', { groupId });
  }

  if (!billDraft || billDraft.groupId !== groupId) {
    return <View style={styles.screen} />;
  }

  const draft = billDraft;
  const entries = draft[section];
  const includedCount = entries.filter((entry) => entry.included).length;
  const editingEntry =
    activeAllocationInput?.section === section
      ? entries.find((entry) => entry.memberId === activeAllocationInput.memberId)
      : undefined;
  const assignedCents = sumIncluded(entries);
  const differenceCents = draft.totalCents - assignedCents;

  function startFreshInput() {
    allocationsBeforeTotalEdit.current = null;
    setReplaceOnNextKey(true);
  }

  function finishEditing() {
    startFreshInput();

    if (activeAllocationInput) {
      handleAllocationBlur(activeAllocationInput.section);
    }
  }

  function handleSelectSection(nextSection: 'payments' | 'shares') {
    finishEditing();
    setSection(nextSection);
  }

  function handlePressMember(entry: EditableAllocation) {
    if (!entry.included) {
      startFreshInput();
      addAllocationMember(section, entry.memberId);
      return;
    }

    finishEditing();

    if (entry.memberId !== editingEntry?.memberId) {
      handleAllocationFocus(section, entry.memberId);
    }
  }

  function handleRemoveEditingMember() {
    if (!editingEntry) {
      return;
    }

    startFreshInput();
    removeAllocationMember(section, editingEntry.memberId);
  }

  function handleResetEven() {
    startFreshInput();
    resetSectionEven(section);
  }

  function handleKeyPress(key: KeypadKey) {
    setReplaceOnNextKey(false);

    if (editingEntry) {
      updateAllocationAmount(
        section,
        editingEntry.memberId,
        applyKeypadKey(editingEntry.amountInput, key, replaceOnNextKey)
      );
      return;
    }

    allocationsBeforeTotalEdit.current ??= { payments: draft.payments, shares: draft.shares };
    updateDraftTotal(
      applyKeypadKey(draft.totalInput, key, replaceOnNextKey),
      allocationsBeforeTotalEdit.current
    );
  }

  function getNote() {
    if (includedCount === 0) {
      return copy.noOneSelected;
    }

    if (differenceCents > 0) {
      return copy.amountMissing(formatCents(differenceCents));
    }

    if (differenceCents < 0) {
      return copy.amountOver(formatCents(-differenceCents));
    }

    return editingEntry
      ? copy.editingAmount(editingEntry.memberName)
      : copy.amountTotal(formatCents(assignedCents));
  }

  function getSectionLabel(tab: 'payments' | 'shares', label: string) {
    return copy.sectionPeople(label, draft[tab].filter((entry) => entry.included).length);
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <HeaderIconButton
          icon="chevron-back"
          label={copy.back}
          onPress={() => navigation.goBack()}
        />
        <View style={styles.headerCopy}>
          <TextInput
            accessibilityLabel={copy.nameField}
            onChangeText={(value) => setBillDraft({ ...draft, name: value })}
            placeholder={copy.billNamePlaceholder}
            placeholderTextColor={colors.textMuted}
            returnKeyType="done"
            style={styles.nameInput}
            value={draft.name}
          />
          <Pressable
            accessibilityLabel={`${copy.dateField}: ${formatDisplayDate(draft.billDate, language)}`}
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => {
              Keyboard.dismiss();
              setIsDateOpen(true);
            }}
            style={styles.dateButton}
          >
            <Text style={styles.dateLabel}>{formatDisplayDate(draft.billDate, language)}</Text>
            <Ionicons color={colors.textMuted} name="chevron-down" size={14} />
          </Pressable>
        </View>
        {draft.billId ? (
          <HeaderIconButton
            icon="trash-outline"
            label={copy.deleteBill}
            onPress={() => confirmDeleteBill(draft.billId!, groupId, goAfterDelete)}
          />
        ) : (
          <View style={styles.headerSpacer} />
        )}
      </View>

      <ScrollView
        contentContainerStyle={styles.bodyContent}
        keyboardShouldPersistTaps="handled"
        style={styles.body}
      >
        <Pressable
          accessibilityLabel={copy.editTotal}
          accessibilityRole="button"
          onPress={finishEditing}
        >
          <Text
            adjustsFontSizeToFit
            numberOfLines={1}
            style={[
              styles.total,
              { fontSize: layout.totalFontSize },
              editingEntry ? styles.totalInactive : null,
            ]}
          >
            ${draft.totalInput || '0'}
          </Text>
        </Pressable>

        <SegmentedControl
          onChange={handleSelectSection}
          options={[
            { key: 'payments', label: getSectionLabel('payments', copy.whoPaid) },
            { key: 'shares', label: getSectionLabel('shares', copy.whoShares) },
          ]}
          value={section}
        />

        <MemberAmountGrid
          editingMemberId={editingEntry?.memberId}
          entries={entries}
          maxRows={layout.maxRows}
          onPressMember={handlePressMember}
        />
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: 12 + insets.bottom }]}>
        <View style={styles.noteRow}>
          <Text style={[styles.note, differenceCents !== 0 ? styles.noteWarning : null]}>
            {getNote()}
          </Text>
          {editingEntry ? (
            <>
              <Pressable
                accessibilityRole="button"
                onPress={handleRemoveEditingMember}
                style={styles.noteAction}
              >
                <Text style={[styles.noteActionLabel, styles.noteActionStrong]}>
                  {copy.removeFromSection}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={finishEditing}
                style={styles.noteAction}
              >
                <Text style={[styles.noteActionLabel, styles.noteActionAccent]}>{copy.done}</Text>
              </Pressable>
            </>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={handleResetEven}
              style={styles.noteAction}
            >
              <Text style={styles.noteActionLabel}>{copy.resetEven}</Text>
            </Pressable>
          )}
        </View>
        <AmountKeypad keyHeight={layout.keyHeight} onKeyPress={handleKeyPress} />
        <Pressable
          accessibilityRole="button"
          onPress={goAfterSave}
          style={[styles.saveButton, { height: layout.saveHeight }]}
        >
          <Text style={styles.saveButtonLabel}>
            {draft.billId ? copy.saveBill : copy.createBill}
          </Text>
        </Pressable>
      </View>

      {isDateOpen ? (
        <CalendarModal
          onChange={(billDate) => setBillDraft({ ...draft, billDate })}
          onClose={() => setIsDateOpen(false)}
          value={draft.billDate}
        />
      ) : null}
    </View>
  );
}
