import { useFocusEffect } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';
import { useCallback, useEffect, useMemo } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { ScreenScaffold } from '../components/ScreenScaffold';
import { SectionCard } from '../components/SectionCard';
import { formatDisplayDate } from '../lib/date';
import { formatCents } from '../lib/money';
import type { RootStackParamList } from '../navigation/types';
import { useSplitmate } from '../state/SplitmateProvider';
import { styles } from './BillsScreen.styles';

type BillsScreenProps = StackScreenProps<RootStackParamList, 'Bills'>;

export function BillsScreen({ navigation, route }: BillsScreenProps) {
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
    return () => setBillSearchQuery('');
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

  if (!groupDetail || groupDetail.group.id !== groupId) {
    return <ScreenScaffold />;
  }

  return (
    <ScreenScaffold>
      <SectionCard
        title={copy.billsSectionTitle}
        action={
          <Pressable onPress={() => openBillEditor()} style={styles.ghostButton}>
            <Text style={styles.ghostButtonLabel}>{copy.newBillAction}</Text>
          </Pressable>
        }
      >
        <TextInput
          onChangeText={setBillSearchQuery}
          placeholder={copy.searchBillsPlaceholder}
          placeholderTextColor="#9b8f7b"
          style={styles.textInput}
          value={billSearchQuery}
        />
        {groupDetail.bills.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateTitle}>{copy.noBillsYet}</Text>
            {/* Future helper copy: Create the first bill to see balances and settlement suggestions update instantly. */}
          </View>
        ) : filteredBills.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateTitle}>{copy.noMatchingBills}</Text>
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
                    <Text style={styles.billSubtitle}>{formatDisplayDate(bill.billDate, language)}</Text>
                  </View>
                  <Text style={styles.billAmount}>{formatCents(bill.totalCents)}</Text>
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </SectionCard>
    </ScreenScaffold>
  );
}
