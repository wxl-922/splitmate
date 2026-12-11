import { useFocusEffect } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';
import { useCallback, useMemo } from 'react';
import { Text, View } from 'react-native';

import { BillRow } from '../components/BillRow';
import { EmptyState } from '../components/EmptyState';
import { MemberAvatar } from '../components/MemberAvatar';
import { ScreenScaffold } from '../components/ScreenScaffold';
import { SectionHeader } from '../components/SectionHeader';
import { buildMemberBillActivity } from '../lib/memberActivity';
import { centsToInput, formatCents, formatSignedCents } from '../lib/money';
import type { RootStackParamList } from '../navigation/types';
import { useSplitmate } from '../state/SplitmateProvider';
import { useColors } from '../state/ThemeProvider';
import { useStyles } from './MemberDetailScreen.styles';

type MemberDetailScreenProps = StackScreenProps<RootStackParamList, 'MemberDetail'>;

export function MemberDetailScreen({ navigation, route }: MemberDetailScreenProps) {
  const colors = useColors();
  const styles = useStyles();
  const { groupDetail, loadGroup, openBillDraft, copy } = useSplitmate();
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

  // What is left of the balance once bills are counted is money already handed over.
  const transferredCents = balance.netCents - (balance.paidCents - balance.owedCents);

  function getNetStyle(netCents: number) {
    return netCents > 0 ? styles.receivable : netCents < 0 ? styles.payable : null;
  }

  function renderStat(label: string, value: string) {
    return (
      <View style={styles.stat}>
        <Text style={styles.statLabel}>{label}</Text>
        <Text adjustsFontSizeToFit numberOfLines={1} style={styles.statValue}>
          {value}
        </Text>
      </View>
    );
  }

  return (
    <ScreenScaffold>
      <View style={styles.hero}>
        <MemberAvatar
          avatar={member.avatar}
          backdrop={colors.surface}
          name={member.name}
          size={88}
        />
        <Text style={[styles.status, getNetStyle(balance.netCents)]}>
          {balance.netCents > 0
            ? copy.receivable
            : balance.netCents < 0
              ? copy.payable
              : copy.settledUp}
        </Text>
        <Text style={styles.net}>{formatCents(Math.abs(balance.netCents))}</Text>
      </View>

      <View style={styles.stats}>
        {renderStat(copy.memberTotalPaid, formatCents(balance.paidCents))}
        {renderStat(copy.memberTotalSpent, formatCents(balance.owedCents))}
        {transferredCents !== 0
          ? renderStat(copy.transfersShort, formatSignedCents(transferredCents))
          : null}
      </View>

      <View style={styles.bills}>
        <SectionHeader title={copy.memberBillDetails} />
        {memberActivity.length === 0 ? (
          <EmptyState icon="receipt-outline" title={copy.noMemberBills} />
        ) : (
          memberActivity.map(({ bill, paidCents, spentCents }) => (
            <BillRow
              amount={
                <Text style={[styles.billNet, getNetStyle(paidCents - spentCents)]}>
                  {formatSignedCents(paidCents - spentCents, centsToInput)}
                </Text>
              }
              bill={bill}
              detail={
                <Text style={styles.billDetail}>
                  {copy.memberBillSummary(centsToInput(paidCents), centsToInput(spentCents))}
                </Text>
              }
              key={bill.id}
              onPress={() => openBill(bill.id)}
            />
          ))
        )}
      </View>
    </ScreenScaffold>
  );
}
