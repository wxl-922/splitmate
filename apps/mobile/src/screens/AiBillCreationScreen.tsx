import { useFocusEffect } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';
import { useCallback, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { ScreenScaffold } from '../components/ScreenScaffold';
import { SectionCard } from '../components/SectionCard';
import { formatDisplayDate } from '../lib/date';
import {
  buildBillDraftFromParsedExpense,
  type ParsedBillCreationDraft,
} from '../lib/expenseParser';
import type { RootStackParamList } from '../navigation/types';
import { parseBillCreationMessageWithQwen } from '../services/qwen';
import { useSplitmate } from '../state/SplitmateProvider';
import { styles } from './AiBillCreationScreen.styles';

type AiBillCreationScreenProps = StackScreenProps<RootStackParamList, 'AiBillCreation'>;

const MISSING_AI_VALUE = '?';

export function AiBillCreationScreen({ navigation, route }: AiBillCreationScreenProps) {
  const [aiExpenseInput, setAiExpenseInput] = useState('');
  const [aiParsedBill, setAiParsedBill] = useState<ParsedBillCreationDraft | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const {
    groupDetail,
    loadGroup,
    openBillDraft,
    setBillDraft,
    language,
    copy,
  } = useSplitmate();
  const { groupId } = route.params;

  useFocusEffect(
    useCallback(() => {
      loadGroup(groupId);
    }, [groupId])
  );

  async function handleAiParse() {
    const trimmedInput = aiExpenseInput.trim();

    if (!trimmedInput) {
      setAiError(copy.aiBillCreationEmptyPrompt);
      setAiParsedBill(null);
      return;
    }

    setIsAiLoading(true);
    setAiError(null);

    try {
      const parsedBill = await parseBillCreationMessageWithQwen(trimmedInput, {
        memberNames: groupDetail?.members.map((member) => member.name),
      });
      setAiParsedBill(parsedBill);
    } catch (error) {
      setAiParsedBill(null);
      setAiError(error instanceof Error ? error.message : copy.alertBillNotReadyTitle);
    } finally {
      setIsAiLoading(false);
    }
  }

  function handleUseAiDraft() {
    if (!groupDetail || groupDetail.group.id !== groupId || !aiParsedBill) {
      return;
    }

    if (openBillDraft(groupId)) {
      setBillDraft((currentDraft) => {
        if (!currentDraft || currentDraft.groupId !== groupId) {
          return currentDraft;
        }

        return buildBillDraftFromParsedExpense(currentDraft, aiParsedBill, groupDetail.members);
      });
      navigation.navigate('BillEditor', { groupId, billId: undefined, returnTo: 'bills' });
    }
  }

  if (!groupDetail || groupDetail.group.id !== groupId) {
    return <ScreenScaffold />;
  }

  function formatParticipantAmount(entry: { amountText?: string }) {
    return entry.amountText || MISSING_AI_VALUE;
  }

  function renderParticipantDetails(entries: { name: string; amountText?: string }[]) {
    if (entries.length === 0) {
      return <Text style={styles.aiResultLine}>{MISSING_AI_VALUE}</Text>;
    }

    return entries.map((entry) => (
      <Text key={`${entry.name}-${entry.amountText ?? 'none'}`} style={styles.aiResultLine}>
        - {entry.name || MISSING_AI_VALUE}: {formatParticipantAmount(entry)}
      </Text>
    ));
  }

  function renderDraftSummary(draft: ParsedBillCreationDraft) {
    const displayDate = draft.billDate
      ? formatDisplayDate(draft.billDate, language)
      : draft.dateText || MISSING_AI_VALUE;

    return (
      <View style={styles.aiResultList}>
        <Text style={styles.aiResultLine}>
          {copy.nameField}: {draft.title || MISSING_AI_VALUE}
        </Text>
        <Text style={styles.aiResultLine}>
          {copy.totalField}: {draft.totalAmountText || MISSING_AI_VALUE}
        </Text>
        <Text style={styles.aiResultLine}>
          {copy.aiBillCreationDateLabel}: {displayDate}
        </Text>
        <View style={styles.aiResultDetailGroup}>
          <Text style={styles.aiResultLine}>{copy.aiBillCreationPaidByLabel}:</Text>
          {renderParticipantDetails(draft.paidBy)}
        </View>
        <View style={styles.aiResultDetailGroup}>
          <Text style={styles.aiResultLine}>{copy.aiBillCreationSharedByLabel}:</Text>
          {renderParticipantDetails(draft.sharedBy)}
        </View>
      </View>
    );
  }

  return (
    <ScreenScaffold>
      <SectionCard title={copy.aiBillCreationTitle}>
        <TextInput
          multiline
          onChangeText={setAiExpenseInput}
          placeholder={copy.aiBillCreationPlaceholder}
          placeholderTextColor="#9b8f7b"
          style={[styles.textInput, styles.multilineInput]}
          textAlignVertical="top"
          value={aiExpenseInput}
        />
        <View style={styles.choiceButtonRow}>
          <Pressable
            disabled={isAiLoading}
            onPress={handleAiParse}
            style={[styles.primaryButton, isAiLoading ? styles.primaryButtonDisabled : null]}
          >
            <Text style={styles.primaryButtonLabel}>
              {isAiLoading ? `${copy.aiBillCreationAction}...` : copy.aiBillCreationAction}
            </Text>
          </Pressable>
        </View>
        {aiError ? <Text style={styles.errorText}>{aiError}</Text> : null}
        {aiParsedBill ? (
          <View style={styles.aiResultWrap}>
            <Text style={styles.aiResultTitle}>{copy.aiBillCreationResultTitle}</Text>
            <View style={styles.aiResultCompareList}>
              {renderDraftSummary(aiParsedBill)}
              <Pressable onPress={handleUseAiDraft} style={styles.primaryButton}>
                <Text style={styles.primaryButtonLabel}>{copy.aiBillCreationUseDraftAction}</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </SectionCard>
    </ScreenScaffold>
  );
}
