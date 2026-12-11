import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { MemberAvatar } from '../components/MemberAvatar';
import { PrimaryButton } from '../components/PrimaryButton';
import { ScreenScaffold } from '../components/ScreenScaffold';
import { SectionHeader } from '../components/SectionHeader';
import { TransferParties } from '../components/TransferParties';
import { formatShortDateTime } from '../lib/date';
import { showDialog } from '../lib/dialog';
import { formatCents, parseAmountInput, sanitizeAmountInput } from '../lib/money';
import type { RootStackParamList } from '../navigation/types';
import { useSplitmate } from '../state/SplitmateProvider';
import { useColors } from '../state/ThemeProvider';
import { SLOT_SIZE, useStyles } from './TransfersScreen.styles';

type TransfersScreenProps = StackScreenProps<RootStackParamList, 'Transfers'>;

type Slot = 'from' | 'to';

export function TransfersScreen({ route }: TransfersScreenProps) {
  const colors = useColors();
  const styles = useStyles();
  const { groupDetail, language, loadGroup, recordTransfer, confirmDeleteTransfer, copy } =
    useSplitmate();
  const { groupId } = route.params;
  const [fromMemberId, setFromMemberId] = useState(route.params.fromMemberId ?? '');
  const [toMemberId, setToMemberId] = useState(route.params.toMemberId ?? '');
  const [amountInput, setAmountInput] = useState(
    route.params.amountCents ? (route.params.amountCents / 100).toFixed(2) : ''
  );

  // Whose avatar is being chosen. Nothing is when the transfer came filled in.
  const [activeSlot, setActiveSlot] = useState<Slot | null>(
    route.params.fromMemberId && route.params.toMemberId ? null : 'from'
  );

  useFocusEffect(
    useCallback(() => {
      loadGroup(groupId);
    }, [groupId])
  );

  if (!groupDetail || groupDetail.group.id !== groupId) {
    return <ScreenScaffold />;
  }

  const { members, recordedTransfers } = groupDetail;

  function handleRecordTransfer() {
    if (!fromMemberId || !toMemberId) {
      showDialog(copy.alertTransferNotReadyTitle, copy.validationTransferPeopleRequired);
      return;
    }

    if (fromMemberId === toMemberId) {
      showDialog(copy.alertTransferNotReadyTitle, copy.validationTransferSameMember);
      return;
    }

    const amountCents = parseAmountInput(amountInput);

    if (amountCents <= 0) {
      showDialog(copy.alertTransferNotReadyTitle, copy.validationTransferAmountRequired);
      return;
    }

    if (!recordTransfer(groupId, fromMemberId, toMemberId, amountCents)) {
      showDialog(copy.alertTransferNotReadyTitle, copy.validationTransferPeopleRequired);
      return;
    }

    setFromMemberId('');
    setToMemberId('');
    setAmountInput('');
    setActiveSlot('from');
  }

  function handleChooseMember(memberId: string) {
    if (activeSlot === 'from') {
      setFromMemberId(memberId);
      setActiveSlot(toMemberId ? null : 'to');
    } else {
      setToMemberId(memberId);
      setActiveSlot(fromMemberId ? null : 'from');
    }
  }

  function renderSlot(slot: Slot, label: string, memberId: string) {
    const member = members.find((entry) => entry.id === memberId);
    const isActive = activeSlot === slot;

    return (
      <Pressable
        accessibilityLabel={`${label}: ${member?.name ?? copy.choosePerson}`}
        accessibilityRole="button"
        accessibilityState={{ expanded: isActive }}
        onPress={() => setActiveSlot(isActive ? null : slot)}
        style={styles.slot}
      >
        <View style={[styles.slotRing, isActive ? styles.slotRingActive : null]}>
          {member ? (
            <MemberAvatar
              avatar={member.avatar}
              backdrop={colors.raised}
              name={member.name}
              size={SLOT_SIZE}
            />
          ) : (
            <View style={styles.emptySlot}>
              <Ionicons color={colors.textMuted} name="person-add-outline" size={28} />
            </View>
          )}
        </View>
        <Text style={styles.slotLabel}>{label}</Text>
        <Text numberOfLines={1} style={[styles.slotName, member ? null : styles.slotPlaceholder]}>
          {member?.name ?? copy.choosePerson}
        </Text>
      </Pressable>
    );
  }

  // One row that scrolls sideways, so the form is the same height for any group size.
  function renderChoices(slot: Slot) {
    const selectedId = slot === 'from' ? fromMemberId : toMemberId;
    const otherId = slot === 'from' ? toMemberId : fromMemberId;

    return (
      <ScrollView
        contentContainerStyle={styles.choiceList}
        horizontal
        keyboardShouldPersistTaps="handled"
        showsHorizontalScrollIndicator={false}
        style={styles.choiceScroller}
      >
        {members.map((member) => {
          const isDisabled = member.id === otherId;
          const isSelected = member.id === selectedId;

          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: isDisabled, selected: isSelected }}
              disabled={isDisabled}
              key={member.id}
              onPress={() => handleChooseMember(member.id)}
              style={[styles.choice, isDisabled ? styles.choiceDisabled : null]}
            >
              <View style={[styles.choiceRing, isSelected ? styles.choiceRingSelected : null]}>
                <MemberAvatar
                  avatar={member.avatar}
                  backdrop={colors.raised}
                  name={member.name}
                  size={46}
                />
              </View>
              <Text numberOfLines={1} style={styles.choiceName}>
                {member.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    );
  }

  return (
    <ScreenScaffold>
      <View style={styles.form}>
        <View style={styles.parties}>
          {renderSlot('from', copy.senderLabel, fromMemberId)}
          <View style={styles.arrow}>
            <Ionicons color={colors.textMuted} name="arrow-forward" size={28} />
          </View>
          {renderSlot('to', copy.receiverLabel, toMemberId)}
        </View>
        {activeSlot ? renderChoices(activeSlot) : null}
        <View style={styles.amountRow}>
          <Text style={styles.currency}>$</Text>
          <TextInput
            accessibilityLabel={copy.transferAmount}
            keyboardType="decimal-pad"
            onChangeText={(value) => setAmountInput(sanitizeAmountInput(value))}
            placeholder="0.00"
            placeholderTextColor={colors.line}
            style={styles.amountInput}
            value={amountInput}
          />
        </View>
        <PrimaryButton label={copy.recordTransfer} onPress={handleRecordTransfer} />
      </View>

      <View style={styles.history}>
        <SectionHeader
          title={copy.transferHistory}
          value={
            recordedTransfers.length > 0 ? copy.transferCount(recordedTransfers.length) : undefined
          }
        />
        {recordedTransfers.length === 0 ? (
          <Text style={styles.emptyText}>{copy.noTransfersYet}</Text>
        ) : (
          recordedTransfers.map((transfer) => (
            <View key={transfer.id} style={styles.historyRow}>
              <TransferParties transfer={transfer} />
              <View style={styles.historyCopy}>
                <Text numberOfLines={2} style={styles.historyLabel}>
                  {copy.paysTo(transfer.fromMemberName, transfer.toMemberName)}
                </Text>
                <Text style={styles.historyDate}>
                  {formatShortDateTime(transfer.transferredAt, language)}
                </Text>
              </View>
              <Text style={styles.historyAmount}>{formatCents(transfer.amountCents)}</Text>
              <Pressable
                accessibilityLabel={copy.actionDelete}
                accessibilityRole="button"
                onPress={() => confirmDeleteTransfer(transfer.id, groupId)}
                style={styles.deleteButton}
              >
                <Ionicons color={colors.textMuted} name="trash-outline" size={20} />
              </Pressable>
            </View>
          ))
        )}
      </View>
    </ScreenScaffold>
  );
}
