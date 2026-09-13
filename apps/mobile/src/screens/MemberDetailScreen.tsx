import { useFocusEffect } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';
import { useCallback, useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ScreenScaffold } from '../components/ScreenScaffold';
import { SectionCard } from '../components/SectionCard';
import { formatDisplayDate } from '../lib/date';
import { buildMemberBillActivity } from '../lib/memberActivity';
import { formatCents } from '../lib/money';
import type { RootStackParamList } from '../navigation/types';
import { useSplitmate } from '../state/SplitmateProvider';
import { styles } from './MemberDetailScreen.styles';

type MemberDetailScreenProps = StackScreenProps<RootStackParamList, 'MemberDetail'>;

export function MemberDetailScreen({ navigation, route }: MemberDetailScreenProps) {
  const { groupDetail, language, loadGroup, openBillDraft, copy } = useSplitmate();
  const { groupId, memberId } = route.params;

  useFocusEffect(
    useCallback(() => {
      loadGroup(groupId);
    }, [groupId])
  );

  const memberActivity = useMemo(() => {
    if (!groupDetail || groupDetail.group.id !== groupId) {
      return [];
    }

    return buildMemberBillActivity(groupDetail.bills, memberId);
  }, [groupDetail, groupId, memberId]);

  if (!groupDetail || groupDetail.group.id !== groupId) {
    return <ScreenScaffold />;
  }

  const member = groupDetail.members.find((entry) => entry.id === memberId);
  const balance = groupDetail.balances.find((entry) => entry.memberId === memberId);

  if (!member || !balance) {
    return <ScreenScaffold />;
  }

  const currentMemberName = member.name;

  function openBill(billId: string) {
    if (openBillDraft(groupId, billId)) {
      navigation.navigate('BillEditor', {
        groupId,
        billId,
        returnTo: 'member',
        memberId,
        memberName: currentMemberName,
      });
    }
  }

  return (
    <ScreenScaffold>
      <View style={styles.statsRow}>
        <View style={styles.statTile}>
          <Text style={styles.statValue}>{formatCents(balance.owedCents)}</Text>
          <Text style={styles.statLabel}>{copy.memberTotalSpent}</Text>
        </View>
        <View style={[styles.statTile, styles.statTileBordered]}>
          <Text style={styles.statValue}>{formatCents(balance.paidCents)}</Text>
          <Text style={styles.statLabel}>{copy.memberTotalPaid}</Text>
        </View>
      </View>

      <SectionCard
        hideBottomDivider={memberActivity.length > 0}
        title={copy.memberBillDetails}
      >
        {memberActivity.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateTitle}>{copy.noMemberBills}</Text>
          </View>
        ) : (
          <View style={styles.billList}>
            {memberActivity.map(({ bill, paidCents, spentCents }) => (
              <Pressable key={bill.id} onPress={() => openBill(bill.id)} style={styles.billCard}>
                <View style={styles.billCardTop}>
                  <View style={styles.billCopy}>
                    <Text ellipsizeMode="tail" numberOfLines={1} style={styles.billTitle}>
                      {bill.name}
                    </Text>
                    <Text style={styles.billSubtitle}>
                      {formatDisplayDate(bill.billDate, language)}
                    </Text>
                  </View>
                  <Text style={styles.billAmount}>{formatCents(bill.totalCents)}</Text>
                </View>
                <View style={styles.memberBillBreakdown}>
                  <View style={styles.memberBillMetric}>
                    <Text style={styles.memberBillMetricLabel}>{copy.memberSpent}</Text>
                    <Text style={styles.memberBillMetricValue}>{formatCents(spentCents)}</Text>
                  </View>
                  <View style={styles.memberBillMetric}>
                    <Text style={styles.memberBillMetricLabel}>{copy.memberPaid}</Text>
                    <Text style={styles.memberBillMetricValue}>{formatCents(paidCents)}</Text>
                  </View>
                  <Text style={styles.rowChevron}>›</Text>
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </SectionCard>
    </ScreenScaffold>
  );
}
