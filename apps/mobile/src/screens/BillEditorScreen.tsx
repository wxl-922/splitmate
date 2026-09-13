import type { StackScreenProps } from '@react-navigation/stack';
import { useEffect, useRef } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { AllocationSection } from '../components/AllocationSection';
import { ScreenScaffold } from '../components/ScreenScaffold';
import { SectionCard } from '../components/SectionCard';
import { formatCents } from '../lib/money';
import type { RootStackParamList } from '../navigation/types';
import { useSplitmate } from '../state/SplitmateProvider';
import { sumIncluded } from '../utils/display';
import { styles } from './BillEditorScreen.styles';

type BillEditorScreenProps = StackScreenProps<RootStackParamList, 'BillEditor'>;

export function BillEditorScreen({ navigation, route }: BillEditorScreenProps) {
  const billMonthInputRef = useRef<TextInput | null>(null);
  const billDayInputRef = useRef<TextInput | null>(null);
  const {
    billDraft,
    setBillDraft,
    updateDraftTotal,
    updateDraftDatePart,
    addAllocationMember,
    updateAllocationAmount,
    handleAllocationBlur,
    handleAllocationFocus,
    removeAllocationMember,
    resetSectionEven,
    saveCurrentBill,
    confirmDeleteBill,
    copy,
  } = useSplitmate();
  const { groupId, memberId, memberName, returnTo } = route.params;

  useEffect(() => {
    return navigation.addListener('beforeRemove', () => {
      setBillDraft(null);
    });
  }, [navigation]);

  function handleDatePartChange(part: 'year' | 'month' | 'day', value: string) {
    const sanitized = updateDraftDatePart(part, value);

    if (part === 'year' && sanitized.length === 4) {
      billMonthInputRef.current?.focus();
    }

    if (part === 'month' && sanitized.length === 2) {
      billDayInputRef.current?.focus();
    }
  }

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
    return <ScreenScaffold />;
  }

  return (
    <ScreenScaffold>
      <SectionCard title={copy.billBasics}>
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldHint}>{copy.nameField}</Text>
          <TextInput
            onChangeText={(value) => setBillDraft({ ...billDraft, name: value })}
            placeholder={copy.billNamePlaceholder}
            placeholderTextColor="#8a8a8a"
            style={styles.textInput}
            value={billDraft.name}
          />
        </View>
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldHint}>{copy.totalField}</Text>
          <TextInput
            keyboardType="decimal-pad"
            onChangeText={updateDraftTotal}
            placeholder="0.00"
            placeholderTextColor="#8a8a8a"
            style={styles.textInput}
            value={billDraft.totalInput}
          />
        </View>
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldHint}>{copy.dateField}</Text>
          <View style={styles.dateInputRow}>
            <TextInput
              keyboardType="number-pad"
              maxLength={4}
              onChangeText={(value) => handleDatePartChange('year', value)}
              placeholder="YYYY"
              placeholderTextColor="#8a8a8a"
              style={[styles.textInput, styles.dateYearInput]}
              value={billDraft.billYearInput}
            />
            <TextInput
              keyboardType="number-pad"
              maxLength={2}
              onChangeText={(value) => handleDatePartChange('month', value)}
              placeholder="MM"
              placeholderTextColor="#8a8a8a"
              ref={billMonthInputRef}
              style={[styles.textInput, styles.dateShortInput]}
              value={billDraft.billMonthInput}
            />
            <TextInput
              keyboardType="number-pad"
              maxLength={2}
              onChangeText={(value) => handleDatePartChange('day', value)}
              placeholder="DD"
              placeholderTextColor="#8a8a8a"
              ref={billDayInputRef}
              style={[styles.textInput, styles.dateShortInput]}
              value={billDraft.billDayInput}
            />
          </View>
        </View>
      </SectionCard>

      <AllocationSection
        entries={billDraft.payments}
        onAddMember={(memberId) => addAllocationMember('payments', memberId)}
        onAmountChange={(memberId, nextValue) => updateAllocationAmount('payments', memberId, nextValue)}
        onAmountBlur={() => handleAllocationBlur('payments')}
        onAmountFocus={(memberId) => handleAllocationFocus('payments', memberId)}
        onRemoveMember={(memberId) => removeAllocationMember('payments', memberId)}
        onReset={() => resetSectionEven('payments')}
        title={copy.whoPaid}
        totalCents={billDraft.totalCents}
      />

      <AllocationSection
        entries={billDraft.shares}
        onAddMember={(memberId) => addAllocationMember('shares', memberId)}
        onAmountChange={(memberId, nextValue) => updateAllocationAmount('shares', memberId, nextValue)}
        onAmountBlur={() => handleAllocationBlur('shares')}
        onAmountFocus={(memberId) => handleAllocationFocus('shares', memberId)}
        onRemoveMember={(memberId) => removeAllocationMember('shares', memberId)}
        onReset={() => resetSectionEven('shares')}
        title={copy.whoShares}
        totalCents={billDraft.totalCents}
      />

      <SectionCard title={copy.readyToSave}>
        <View style={styles.inlineStatRow}>
          <Text style={styles.inlineStatLabel}>{copy.paymentsTotal}</Text>
          <Text style={styles.inlineStatValue}>{formatCents(sumIncluded(billDraft.payments))}</Text>
        </View>
        <View style={styles.inlineStatRow}>
          <Text style={styles.inlineStatLabel}>{copy.sharesTotal}</Text>
          <Text style={styles.inlineStatValue}>{formatCents(sumIncluded(billDraft.shares))}</Text>
        </View>
        <Pressable onPress={goAfterSave} style={styles.primaryButton}>
          <Text style={styles.primaryButtonLabel}>{billDraft.billId ? copy.saveBill : copy.createBill}</Text>
        </Pressable>
        {billDraft.billId ? (
          <Pressable
            onPress={() => confirmDeleteBill(billDraft.billId!, groupId, goAfterDelete)}
            style={styles.dangerButton}
          >
            <Text style={styles.dangerButtonLabel}>{copy.deleteBill}</Text>
          </Pressable>
        ) : null}
      </SectionCard>
    </ScreenScaffold>
  );
}
