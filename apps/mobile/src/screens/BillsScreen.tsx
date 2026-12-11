import { useFocusEffect } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';
import { useCallback, useEffect, useMemo } from 'react';
import { Text, View } from 'react-native';

import { BillActionBar } from '../components/BillActionBar';
import { BillRow } from '../components/BillRow';
import { EmptyState } from '../components/EmptyState';
import { PayerAvatars } from '../components/PayerAvatars';
import { ScreenScaffold } from '../components/ScreenScaffold';
import { SearchField } from '../components/SearchField';
import { SectionHeader } from '../components/SectionHeader';
import { formatDisplayDate, formatMonth } from '../lib/date';
import { formatCents } from '../lib/money';
import type { RootStackParamList } from '../navigation/types';
import { useSplitmate } from '../state/SplitmateProvider';
import type { BillDetails } from '../types';
import { useStyles } from './BillsScreen.styles';

type BillsScreenProps = StackScreenProps<RootStackParamList, 'Bills'>;

/** Bills come sorted by date, so every month is one uninterrupted run. */
function groupByMonth(bills: BillDetails[]) {
  const months: BillDetails[][] = [];

  for (const bill of bills) {
    const month = months[months.length - 1];

    if (month && formatMonth(month[0].billDate) === formatMonth(bill.billDate)) {
      month.push(bill);
    } else {
      months.push([bill]);
    }
  }

  return months;
}

export function BillsScreen({ navigation, route }: BillsScreenProps) {
  const styles = useStyles();
  const {
    groupDetail,
    billSearchQuery,
    setBillSearchQuery,
    loadGroup,
    openBillDraft,
    language,
    copy,
  } = useSplitmate();
  const { groupId } = route.params;

  useFocusEffect(
    useCallback(() => {
      loadGroup(groupId);
    }, [groupId])
  );

  useEffect(() => {
    return () => {
      setBillSearchQuery('');
    };
  }, []);

  const filteredBills = useMemo(() => {
    if (!groupDetail || groupDetail.group.id !== groupId) {
      return [];
    }

    const normalizedBillSearchQuery = billSearchQuery.trim().toLocaleLowerCase();

    return groupDetail.bills.filter((bill) => {
      if (!normalizedBillSearchQuery) {
        return true;
      }

      const participantText = bill.payments
        .filter((entry) => entry.included)
        .map((entry) => entry.memberName)
        .join(' ');

      return `${bill.name} ${participantText}`
        .concat(` ${formatDisplayDate(bill.billDate, language)}`)
        .toLocaleLowerCase()
        .includes(normalizedBillSearchQuery);
    });
  }, [billSearchQuery, copy, groupDetail, groupId, language]);

  function openBillEditor(billId?: string) {
    if (openBillDraft(groupId, billId)) {
      navigation.navigate('BillEditor', { groupId, billId, returnTo: 'bills' });
    }
  }

  function renderPayers(bill: BillDetails) {
    const payers = bill.payments.filter((payment) => payment.included);

    return payers.length > 0 ? (
      <View style={styles.payers}>
        <PayerAvatars bill={bill} />
        <Text numberOfLines={1} style={styles.payersLabel}>
          {copy.payersSummary(payers[0].memberName, payers.length)}
        </Text>
      </View>
    ) : null;
  }

  if (!groupDetail || groupDetail.group.id !== groupId) {
    return <ScreenScaffold />;
  }

  return (
    <ScreenScaffold
      footer={
        <BillActionBar
          onCreateManually={() => openBillEditor()}
          onCreateWithAi={() => navigation.navigate('AiBillCreation', { groupId })}
        />
      }
    >
      {groupDetail.bills.length > 0 ? (
        <SearchField
          onChangeText={setBillSearchQuery}
          placeholder={copy.searchBillsPlaceholder}
          value={billSearchQuery}
        />
      ) : null}
      {filteredBills.length === 0 ? (
        <EmptyState
          icon={groupDetail.bills.length === 0 ? 'receipt-outline' : 'search'}
          title={groupDetail.bills.length === 0 ? copy.noBillsYet : copy.noMatchingBills}
        />
      ) : (
        groupByMonth(filteredBills).map((bills) => (
          <View key={formatMonth(bills[0].billDate)} style={styles.month}>
            <SectionHeader
              title={formatMonth(bills[0].billDate, language)}
              value={formatCents(bills.reduce((sum, bill) => sum + bill.totalCents, 0))}
            />
            {bills.map((bill) => (
              <BillRow
                amount={<Text style={styles.amount}>{formatCents(bill.totalCents)}</Text>}
                bill={bill}
                detail={renderPayers(bill)}
                key={bill.id}
                onPress={() => openBillEditor(bill.id)}
              />
            ))}
          </View>
        ))
      )}
    </ScreenScaffold>
  );
}
