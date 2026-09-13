import { useFocusEffect } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';
import { useCallback, useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';

import { ScreenScaffold } from '../components/ScreenScaffold';
import { SectionCard } from '../components/SectionCard';
import { formatCents, parseAmountInput, sanitizeAmountInput } from '../lib/money';
import type { RootStackParamList } from '../navigation/types';
import { useSplitmate } from '../state/SplitmateProvider';
import { styles } from './TransfersScreen.styles';

type TransfersScreenProps = StackScreenProps<RootStackParamList, 'Transfers'>;

export function TransfersScreen({ route }: TransfersScreenProps) {
  const { groupDetail, language, loadGroup, recordTransfer, confirmDeleteTransfer, copy } =
    useSplitmate();
  const { groupId } = route.params;
  const [fromMemberId, setFromMemberId] = useState(route.params.fromMemberId ?? '');
  const [toMemberId, setToMemberId] = useState(route.params.toMemberId ?? '');
  const [amountInput, setAmountInput] = useState(
    route.params.amountCents ? (route.params.amountCents / 100).toFixed(2) : ''
  );

  useFocusEffect(
    useCallback(() => {
      loadGroup(groupId);
    }, [groupId])
  );

  if (!groupDetail || groupDetail.group.id !== groupId) {
    return <ScreenScaffold />;
  }

  function handleRecordTransfer() {
    if (!fromMemberId || !toMemberId) {
      Alert.alert(copy.alertTransferNotReadyTitle, copy.validationTransferPeopleRequired);
      return;
    }

    if (fromMemberId === toMemberId) {
      Alert.alert(copy.alertTransferNotReadyTitle, copy.validationTransferSameMember);
      return;
    }

    const amountCents = parseAmountInput(amountInput);

    if (amountCents <= 0) {
      Alert.alert(copy.alertTransferNotReadyTitle, copy.validationTransferAmountRequired);
      return;
    }

    if (!recordTransfer(groupId, fromMemberId, toMemberId, amountCents)) {
      Alert.alert(copy.alertTransferNotReadyTitle, copy.validationTransferPeopleRequired);
      return;
    }

    setFromMemberId('');
    setToMemberId('');
    setAmountInput('');
  }

  function formatTransferTime(timestamp: number) {
    return new Date(timestamp).toLocaleString(language === 'zh' ? 'zh-CN' : 'en-US');
  }

  return (
    <ScreenScaffold>
      <SectionCard title={copy.recordTransfer}>
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldHint}>{copy.senderLabel}</Text>
          <View style={styles.selectorChipRow}>
            {groupDetail.members.map((member) => (
              <Pressable
                key={member.id}
                onPress={() => setFromMemberId(member.id)}
                style={[
                  styles.selectorChip,
                  fromMemberId === member.id ? styles.selectorChipActive : null,
                ]}
              >
                <Text
                  style={[
                    styles.selectorChipLabel,
                    fromMemberId === member.id ? styles.selectorChipLabelActive : null,
                  ]}
                >
                  {member.avatar} {member.name}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.fieldHint}>{copy.receiverLabel}</Text>
          <View style={styles.selectorChipRow}>
            {groupDetail.members.map((member) => (
              <Pressable
                key={member.id}
                onPress={() => setToMemberId(member.id)}
                style={[
                  styles.selectorChip,
                  toMemberId === member.id ? styles.selectorChipActive : null,
                ]}
              >
                <Text
                  style={[
                    styles.selectorChipLabel,
                    toMemberId === member.id ? styles.selectorChipLabelActive : null,
                  ]}
                >
                  {member.avatar} {member.name}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.fieldHint}>{copy.transferAmount}</Text>
          <TextInput
            keyboardType="decimal-pad"
            onChangeText={(value) => setAmountInput(sanitizeAmountInput(value))}
            placeholder="0.00"
            placeholderTextColor="#8a8a8a"
            style={styles.textInput}
            value={amountInput}
          />
        </View>

        <Pressable onPress={handleRecordTransfer} style={styles.primaryButton}>
          <Text style={styles.primaryButtonLabel}>{copy.recordTransfer}</Text>
        </Pressable>
      </SectionCard>

      <SectionCard
        hideBottomDivider={groupDetail.recordedTransfers.length > 0}
        title={copy.transferHistory}
        action={
          groupDetail.recordedTransfers.length > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeLabel}>
                {copy.transferCount(groupDetail.recordedTransfers.length)}
              </Text>
            </View>
          ) : null
        }
      >
        {groupDetail.recordedTransfers.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateTitle}>{copy.noTransfersYet}</Text>
          </View>
        ) : (
          <View style={styles.transferList}>
            {groupDetail.recordedTransfers.map((transfer) => (
              <View key={transfer.id} style={styles.transferRow}>
                <View style={styles.transferCopy}>
                  <Text ellipsizeMode="tail" numberOfLines={1} style={styles.transferText}>
                    {copy.transferSummary(
                      transfer.fromMemberAvatar,
                      transfer.fromMemberName,
                      transfer.toMemberAvatar,
                      transfer.toMemberName
                    )}
                  </Text>
                  <Text style={styles.transferHistoryMeta}>
                    {formatTransferTime(transfer.transferredAt)}
                  </Text>
                </View>
                <View style={styles.transferHistoryActions}>
                  <Text style={styles.transferAmount}>{formatCents(transfer.amountCents)}</Text>
                  <Pressable
                    accessibilityLabel={copy.actionDelete}
                    accessibilityRole="button"
                    onPress={() => confirmDeleteTransfer(transfer.id, groupId)}
                    style={styles.transferDeleteButton}
                  >
                    <Text style={styles.transferDeleteButtonLabel}>−</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}
      </SectionCard>
    </ScreenScaffold>
  );
}
