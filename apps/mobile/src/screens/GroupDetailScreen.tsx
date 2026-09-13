import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';
import { useCallback, useLayoutEffect } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ScreenScaffold } from '../components/ScreenScaffold';
import { SectionCard } from '../components/SectionCard';
import { formatCents } from '../lib/money';
import type { RootStackParamList } from '../navigation/types';
import { useSplitmate } from '../state/SplitmateProvider';
import { styles } from './GroupDetailScreen.styles';

type GroupDetailScreenProps = StackScreenProps<RootStackParamList, 'GroupDetail'>;

export function GroupDetailScreen({ navigation, route }: GroupDetailScreenProps) {
  const { groupDetail, loadGroup, copy } = useSplitmate();
  const { groupId } = route.params;

  useFocusEffect(
    useCallback(() => {
      loadGroup(groupId);
    }, [groupId])
  );

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable
          accessibilityLabel={copy.groupSettings}
          accessibilityRole="button"
          onPress={() => navigation.navigate('BillGroupSettings', { groupId })}
          style={styles.headerMoreButton}
        >
          <Ionicons color="#111111" name="ellipsis-horizontal" size={24} />
        </Pressable>
      ),
    });
  }, [copy.groupSettings, groupId, navigation]);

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
          style={[styles.statTile, styles.statTileBordered]}
        >
          <Text style={styles.statValue}>{groupDetail.bills.length}</Text>
          <Text style={styles.statLabel}>{copy.bills}</Text>
        </Pressable>
        <View style={[styles.statTile, styles.statTileBordered]}>
          <Text style={styles.statValue}>
            {formatCents(groupDetail.bills.reduce((sum, bill) => sum + bill.totalCents, 0))}
          </Text>
          <Text style={styles.statLabel}>{copy.tracked}</Text>
        </View>
      </View>

      <SectionCard
        hideBottomDivider={groupDetail.balances.length > 0 || groupDetail.transfers.length > 0}
        title={copy.settleUp}
        action={
          <View style={styles.cardActions}>
            {groupDetail.transfers.length > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeLabel}>
                  {copy.transferCount(groupDetail.transfers.length)}
                </Text>
              </View>
            ) : null}
            <Pressable
              accessibilityRole="button"
              onPress={() => navigation.navigate('Transfers', { groupId })}
              style={styles.ghostButton}
            >
              <Text style={styles.ghostButtonLabel}>{copy.transferHistory}</Text>
            </Pressable>
          </View>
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
              <Pressable
                accessibilityRole="button"
                key={`${transfer.fromMemberId}-${transfer.toMemberId}`}
                onPress={() =>
                  navigation.navigate('Transfers', {
                    groupId,
                    fromMemberId: transfer.fromMemberId,
                    toMemberId: transfer.toMemberId,
                    amountCents: transfer.amountCents,
                  })
                }
                style={styles.transferRow}
              >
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
                <View style={styles.transferSuggestionActions}>
                  <Text style={styles.transferAmount}>{formatCents(transfer.amountCents)}</Text>
                  <Text style={styles.rowChevron}>›</Text>
                </View>
              </Pressable>
            ))}
          </View>
        )}
        <View style={styles.balanceList}>
          {groupDetail.balances.map((balance) => (
            <Pressable
              accessibilityRole="button"
              key={balance.memberId}
              onPress={() =>
                navigation.navigate('MemberDetail', {
                  groupId,
                  memberId: balance.memberId,
                  memberName: balance.memberName,
                })
              }
              style={styles.balanceRow}
            >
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
              <Text style={styles.rowChevron}>›</Text>
            </Pressable>
          ))}
        </View>
      </SectionCard>
    </ScreenScaffold>
  );
}
