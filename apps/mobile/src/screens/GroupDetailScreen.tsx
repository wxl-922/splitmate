import { useFocusEffect } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';
import { useCallback, useEffect } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { ScreenScaffold } from '../components/ScreenScaffold';
import { SectionCard } from '../components/SectionCard';
import { formatCents } from '../lib/money';
import type { RootStackParamList } from '../navigation/types';
import { useSplitmate } from '../state/SplitmateProvider';
import { styles } from './GroupDetailScreen.styles';

type GroupDetailScreenProps = StackScreenProps<RootStackParamList, 'GroupDetail'>;

export function GroupDetailScreen({ navigation, route }: GroupDetailScreenProps) {
  const {
    groupDetail,
    groupNameInput,
    setGroupNameInput,
    loadGroup,
    handleUpdateGroupName,
    confirmDeleteGroup,
    copy,
  } = useSplitmate();
  const { groupId } = route.params;

  useFocusEffect(
    useCallback(() => {
      loadGroup(groupId);
    }, [groupId])
  );

  useEffect(() => {
    setGroupNameInput(groupDetail?.group.id === groupId ? groupDetail.group.name : '');
  }, [groupDetail?.group.id, groupDetail?.group.name, groupId]);

  if (!groupDetail || groupDetail.group.id !== groupId) {
    return <ScreenScaffold />;
  }

  return (
    <ScreenScaffold>
      <View style={styles.statsRow}>
        <Pressable
          onPress={() => navigation.navigate('Members', { groupId: groupDetail.group.id })}
          style={styles.statTile}
        >
          <Text style={styles.statValue}>{groupDetail.members.length}</Text>
          <Text style={styles.statLabel}>{copy.members}</Text>
        </Pressable>
        <Pressable
          onPress={() => navigation.navigate('Bills', { groupId: groupDetail.group.id })}
          style={styles.statTile}
        >
          <Text style={styles.statValue}>{groupDetail.bills.length}</Text>
          <Text style={styles.statLabel}>{copy.bills}</Text>
        </Pressable>
      </View>
      <View style={styles.statsRow}>
        <View style={[styles.statTile, styles.statTileFullWidth]}>
          <Text style={styles.statValue}>
            {formatCents(groupDetail.bills.reduce((sum, bill) => sum + bill.totalCents, 0))}
          </Text>
          <Text style={styles.statLabel}>{copy.tracked}</Text>
        </View>
      </View>

      <SectionCard
        title={copy.settleUp}
        action={
          groupDetail.transfers.length === 0 ? null : (
            <View style={styles.badge}>
              <Text style={styles.badgeLabel}>{copy.transferCount(groupDetail.transfers.length)}</Text>
            </View>
          )
        }
      >
        {groupDetail.transfers.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateTitle}>{copy.allSettled}</Text>
            {/* Future helper copy: Once bills are added, Splitmate will suggest the smallest set of transfers it can find. */}
          </View>
        ) : (
          <View style={styles.transferList}>
            {groupDetail.transfers.map((transfer) => (
              <View key={`${transfer.fromMemberId}-${transfer.toMemberId}`} style={styles.transferRow}>
                <View style={styles.transferCopy}>
                  <Text ellipsizeMode="tail" numberOfLines={1} style={styles.transferText}>
                    {copy.senderLabel}: {transfer.fromMemberAvatar}{' '}
                    {transfer.fromMemberName}
                  </Text>
                  <Text ellipsizeMode="tail" numberOfLines={1} style={styles.transferText}>
                    {copy.receiverLabel}: {transfer.toMemberAvatar}{' '}
                    {transfer.toMemberName}
                  </Text>
                </View>
                <Text style={styles.transferAmount}>{formatCents(transfer.amountCents)}</Text>
              </View>
            ))}
          </View>
        )}
        <View style={styles.balanceList}>
          {groupDetail.balances.map((balance) => (
            <View key={balance.memberId} style={styles.balanceRow}>
              <Text ellipsizeMode="tail" numberOfLines={1} style={styles.balanceLabel}>
                {balance.memberAvatar} {balance.memberName}
              </Text>
              <Text
                style={[
                  styles.balanceAmount,
                  balance.netCents >= 0 ? styles.balancePositive : styles.balanceNegative,
                ]}
              >
                {balance.netCents >= 0
                  ? copy.receivesAmount(formatCents(Math.abs(balance.netCents)))
                  : copy.sendsAmount(formatCents(Math.abs(balance.netCents)))}
              </Text>
            </View>
          ))}
        </View>
      </SectionCard>

      <SectionCard title={copy.groupSettings}>
        <TextInput
          onChangeText={setGroupNameInput}
          placeholder={copy.groupNamePlaceholder}
          placeholderTextColor="#8a8a8a"
          style={styles.textInput}
          value={groupNameInput}
        />
        <Pressable onPress={() => handleUpdateGroupName(groupDetail.group.id)} style={styles.primaryButton}>
          <Text style={styles.primaryButtonLabel}>{copy.saveGroupName}</Text>
        </Pressable>
        <Pressable
          onPress={() =>
            confirmDeleteGroup(groupDetail.group.id, groupDetail.group.name, () =>
              navigation.popTo('Groups')
            )
          }
          style={styles.dangerButton}
        >
          <Text style={styles.dangerButtonLabel}>{copy.deleteGroup}</Text>
        </Pressable>
      </SectionCard>
    </ScreenScaffold>
  );
}
