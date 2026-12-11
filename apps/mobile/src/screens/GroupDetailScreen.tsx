import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';
import { useCallback, useLayoutEffect, useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { BillActionBar } from '../components/BillActionBar';
import { HeaderIconButton } from '../components/HeaderIconButton';
import { MemberAvatar } from '../components/MemberAvatar';
import { PayerAvatars } from '../components/PayerAvatars';
import { ScreenScaffold } from '../components/ScreenScaffold';
import { TransferParties } from '../components/TransferParties';
import { formatShortDate } from '../lib/date';
import { centsToInput, formatCents, formatSignedCents } from '../lib/money';
import type { RootStackParamList } from '../navigation/types';
import { useSplitmate } from '../state/SplitmateProvider';
import { useColors } from '../state/ThemeProvider';
import { NARROW_WIDTH } from '../theme';
import type { MemberBalance, SettlementTransfer } from '../types';
import { useStyles } from './GroupDetailScreen.styles';

type GroupDetailScreenProps = StackScreenProps<RootStackParamList, 'GroupDetail'>;

const COLLAPSED_BALANCES = 5;
const COLLAPSED_TRANSFERS = 2;
const RECENT_BILLS = 6;

const COLUMN_WIDTHS = { name: 84, amount: 88 };
// Leaves more room for the bars between the two columns.
const NARROW_COLUMN_WIDTHS = { name: 78, amount: 70 };

/** Hides the tail of a list, unless that would only hide a single row. */
function collapse<T>(items: T[], limit: number, isExpanded: boolean) {
  return isExpanded || items.length <= limit + 1 ? items : items.slice(0, limit);
}

export function GroupDetailScreen({ navigation, route }: GroupDetailScreenProps) {
  const colors = useColors();
  const styles = useStyles();
  const { groupDetail, loadGroup, openBillDraft, language, copy } = useSplitmate();
  const [showAllBalances, setShowAllBalances] = useState(false);
  const [showAllTransfers, setShowAllTransfers] = useState(false);
  const { width } = useWindowDimensions();
  const columnWidths = width < NARROW_WIDTH ? NARROW_COLUMN_WIDTHS : COLUMN_WIDTHS;
  const { groupId } = route.params;

  useFocusEffect(
    useCallback(() => {
      loadGroup(groupId);
    }, [groupId])
  );

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <HeaderIconButton
          icon="ellipsis-horizontal"
          label={copy.groupSettings}
          onPress={() => navigation.navigate('BillGroupSettings', { groupId })}
        />
      ),
    });
  }, [copy.groupSettings, groupId, navigation]);

  if (!groupDetail || groupDetail.group.id !== groupId) {
    return <ScreenScaffold />;
  }

  const { members, bills, transfers } = groupDetail;
  const totalCents = bills.reduce((sum, bill) => sum + bill.totalCents, 0);
  const balances = [...groupDetail.balances].sort(
    (left, right) => Math.abs(right.netCents) - Math.abs(left.netCents)
  );
  const visibleBalances = collapse(balances, COLLAPSED_BALANCES, showAllBalances);
  const visibleTransfers = collapse(transfers, COLLAPSED_TRANSFERS, showAllTransfers);
  const largestNetCents = Math.abs(balances[0]?.netCents ?? 0);

  function openBill(billId?: string) {
    if (openBillDraft(groupId, billId)) {
      navigation.navigate('BillEditor', { groupId, billId, returnTo: 'group' });
    }
  }

  function openMembers() {
    navigation.navigate('Members', { groupId });
  }

  function renderBalance(balance: MemberBalance) {
    const barWidth = `${(Math.abs(balance.netCents) / largestNetCents) * 100}%` as const;

    return (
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
        <View style={[styles.balanceMember, { width: columnWidths.name }]}>
          <MemberAvatar avatar={balance.memberAvatar} name={balance.memberName} size={22} />
          <Text numberOfLines={1} style={styles.balanceName}>
            {balance.memberName}
          </Text>
        </View>
        <View style={styles.balanceChart}>
          <View style={[styles.balanceHalf, styles.payableHalf]}>
            {balance.netCents < 0 ? (
              <View style={[styles.bar, styles.payableBar, { width: barWidth }]} />
            ) : null}
          </View>
          <View style={styles.balanceAxis} />
          <View style={styles.balanceHalf}>
            {balance.netCents > 0 ? (
              <View style={[styles.bar, styles.receivableBar, { width: barWidth }]} />
            ) : null}
          </View>
        </View>
        <Text
          adjustsFontSizeToFit
          numberOfLines={1}
          style={[styles.balanceAmount, { width: columnWidths.amount }]}
        >
          {formatSignedCents(balance.netCents, centsToInput)}
        </Text>
      </Pressable>
    );
  }

  function renderTransfer(transfer: SettlementTransfer) {
    const label = copy.paysTo(transfer.fromMemberName, transfer.toMemberName);
    const amount = formatCents(transfer.amountCents);

    return (
      <Pressable
        accessibilityLabel={`${copy.recordTransfer}: ${label}, ${amount}`}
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
        style={({ pressed }) => [styles.transferRow, pressed ? styles.transferRowPressed : null]}
      >
        <TransferParties transfer={transfer} />
        <Text numberOfLines={2} style={styles.transferLabel}>
          {label}
        </Text>
        <Text style={styles.transferAmount}>{amount}</Text>
        <Ionicons color={colors.textMuted} name="chevron-forward" size={16} />
      </Pressable>
    );
  }

  return (
    <ScreenScaffold
      footer={
        <BillActionBar
          onCreateManually={() => openBill()}
          onCreateWithAi={() => navigation.navigate('AiBillCreation', { groupId })}
        />
      }
    >
      <View style={styles.totalRow}>
        <Text adjustsFontSizeToFit numberOfLines={1} style={styles.total}>
          {formatCents(totalCents)}
        </Text>
        <Pressable accessibilityRole="button" onPress={openMembers} style={styles.membersLink}>
          <Text style={styles.membersLinkLabel}>
            {members.length} {copy.membersUnit(members.length)}
          </Text>
          <Ionicons color={colors.textMuted} name="chevron-forward" size={16} />
        </Pressable>
      </View>

      <View style={styles.panel}>
        {members.length === 0 ? (
          <Pressable accessibilityRole="button" onPress={openMembers} style={styles.panelToggle}>
            <Text style={styles.linkLabel}>{copy.noMembersYet}</Text>
          </Pressable>
        ) : (
          <>
            <View
              style={[
                styles.legend,
                { marginLeft: columnWidths.name, marginRight: columnWidths.amount },
              ]}
            >
              <View style={styles.balanceHalf}>
                <Text numberOfLines={1} style={[styles.legendLabel, styles.payableLabel]}>
                  {copy.payable}
                </Text>
              </View>
              <View style={styles.legendAxis} />
              <View style={styles.balanceHalf}>
                <Text numberOfLines={1} style={[styles.legendLabel, styles.receivableLabel]}>
                  {copy.receivable}
                </Text>
              </View>
            </View>
            {visibleBalances.map(renderBalance)}
            {balances.length > COLLAPSED_BALANCES + 1 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: showAllBalances }}
                onPress={() => setShowAllBalances(!showAllBalances)}
                style={styles.panelToggle}
              >
                <Text style={styles.linkLabel}>
                  {showAllBalances
                    ? copy.showLess
                    : copy.showMorePeople(balances.length - COLLAPSED_BALANCES)}
                </Text>
              </Pressable>
            ) : null}
          </>
        )}
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {transfers.length > 0
              ? copy.transfersLeft(transfers.length)
              : bills.length > 0
                ? copy.allSettled
                : copy.settleUp}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate('Transfers', { groupId })}
            style={styles.link}
          >
            <Text style={styles.linkLabel}>{copy.transferHistory}</Text>
          </Pressable>
        </View>
        {visibleTransfers.map(renderTransfer)}
        {transfers.length > COLLAPSED_TRANSFERS + 1 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: showAllTransfers }}
            onPress={() => setShowAllTransfers(!showAllTransfers)}
            style={styles.moreButton}
          >
            <Text style={styles.moreButtonLabel}>
              {showAllTransfers
                ? copy.showLess
                : copy.showMoreTransfers(transfers.length - COLLAPSED_TRANSFERS)}
            </Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {bills.length} {copy.billsUnit(bills.length)}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate('Bills', { groupId })}
            style={styles.link}
          >
            <Text style={styles.linkLabel}>{copy.viewAll}</Text>
          </Pressable>
        </View>
        {bills.length === 0 ? (
          <Text style={styles.emptyText}>{copy.noBillsYet}</Text>
        ) : (
          <ScrollView
            contentContainerStyle={styles.billList}
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.billScroller}
          >
            {bills.slice(0, RECENT_BILLS).map((bill) => (
              <Pressable
                accessibilityRole="button"
                key={bill.id}
                onPress={() => openBill(bill.id)}
                style={styles.billCard}
              >
                <Text adjustsFontSizeToFit numberOfLines={1} style={styles.billAmount}>
                  {formatCents(bill.totalCents)}
                </Text>
                <Text numberOfLines={1} style={styles.billName}>
                  {bill.name}
                </Text>
                <View style={styles.billMeta}>
                  <PayerAvatars bill={bill} />
                  <Text style={styles.billDate}>{formatShortDate(bill.billDate, language)}</Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        )}
      </View>
    </ScreenScaffold>
  );
}
