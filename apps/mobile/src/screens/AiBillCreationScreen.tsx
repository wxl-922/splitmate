import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';
import { useCallback, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { MemberAvatar } from '../components/MemberAvatar';
import { PrimaryButton } from '../components/PrimaryButton';
import { ScreenScaffold } from '../components/ScreenScaffold';
import { formatDisplayDate } from '../lib/date';
import {
  buildBillDraftFromParsedExpense,
  type ParsedBillCreationDraft,
  type ParsedExpenseParticipant,
} from '../lib/expenseParser';
import type { RootStackParamList } from '../navigation/types';
import { parseBillCreationMessageWithQwen } from '../services/qwen';
import { useSplitmate } from '../state/SplitmateProvider';
import { useColors } from '../state/ThemeProvider';
import { useStyles } from './AiBillCreationScreen.styles';

type AiBillCreationScreenProps = StackScreenProps<RootStackParamList, 'AiBillCreation'>;

const MISSING_AI_VALUE = '?';

export function AiBillCreationScreen({ navigation, route }: AiBillCreationScreenProps) {
  const colors = useColors();
  const styles = useStyles();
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

  // A draft only answers the description it was made from.
  function handleChangeInput(value: string) {
    setAiExpenseInput(value);
    setAiParsedBill(null);
    setAiError(null);
  }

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

  const { members } = groupDetail;
  const actionLabel = isAiLoading ? `${copy.aiBillCreationAction}...` : copy.aiBillCreationAction;

  function renderParticipants(title: string, entries: ParsedExpenseParticipant[]) {
    return (
      <View style={styles.participants}>
        <Text style={styles.participantsTitle}>{title}</Text>
        {entries.length === 0 ? (
          <Text style={styles.participantName}>{MISSING_AI_VALUE}</Text>
        ) : (
          entries.map((entry, index) => {
            const member = members.find(
              ({ name }) => name.toLocaleLowerCase() === entry.name.trim().toLocaleLowerCase()
            );

            return (
              <View key={`${entry.name}-${index}`} style={styles.participant}>
                {member ? (
                  <MemberAvatar
                    avatar={member.avatar}
                    backdrop={colors.raised}
                    name={member.name}
                    size={32}
                  />
                ) : null}
                <Text numberOfLines={1} style={styles.participantName}>
                  {entry.name || MISSING_AI_VALUE}
                </Text>
                {entry.amountText ? (
                  <Text style={styles.participantAmount}>{entry.amountText}</Text>
                ) : null}
              </View>
            );
          })
        )}
      </View>
    );
  }

  function renderDraft(draft: ParsedBillCreationDraft) {
    return (
      <View style={styles.draft}>
        <View style={styles.draftHeader}>
          <Text style={styles.draftName}>{draft.title || MISSING_AI_VALUE}</Text>
          <Text adjustsFontSizeToFit numberOfLines={1} style={styles.draftTotal}>
            ${draft.totalAmountText || MISSING_AI_VALUE}
          </Text>
          <Text style={styles.draftDate}>
            {draft.billDate
              ? formatDisplayDate(draft.billDate, language)
              : draft.dateText || MISSING_AI_VALUE}
          </Text>
        </View>
        {renderParticipants(copy.aiBillCreationPaidByLabel, draft.paidBy)}
        {renderParticipants(copy.aiBillCreationSharedByLabel, draft.sharedBy)}
      </View>
    );
  }

  return (
    <ScreenScaffold
      footer={
        <PrimaryButton
          disabled={isAiLoading}
          label={aiParsedBill ? copy.aiBillCreationUseDraftAction : actionLabel}
          onPress={aiParsedBill ? handleUseAiDraft : handleAiParse}
        />
      }
      footerFollowsKeyboard
    >
      <Text accessibilityRole="header" style={styles.prompt}>
        {copy.aiBillCreationPrompt}
      </Text>
      <TextInput
        accessibilityLabel={copy.aiBillCreationPrompt}
        editable={!isAiLoading}
        multiline
        onChangeText={handleChangeInput}
        placeholder={copy.aiBillCreationPlaceholder}
        placeholderTextColor={colors.textMuted}
        style={styles.input}
        textAlignVertical="top"
        value={aiExpenseInput}
      />
      {aiError ? <Text style={styles.error}>{aiError}</Text> : null}
      {aiParsedBill ? (
        <>
          {renderDraft(aiParsedBill)}
          <Pressable
            accessibilityRole="button"
            disabled={isAiLoading}
            onPress={handleAiParse}
            style={styles.retry}
          >
            <Text style={styles.retryLabel}>
              {isAiLoading ? actionLabel : copy.aiBillCreationRetry}
            </Text>
          </Pressable>
        </>
      ) : members.length >= 2 && !aiExpenseInput ? (
        <View style={styles.examples}>
          {copy.aiBillCreationExamples(members[0].name, members[1].name).map((example) => (
            <Pressable
              accessibilityRole="button"
              key={example}
              onPress={() => handleChangeInput(example)}
              style={styles.example}
            >
              <Ionicons color={colors.textMuted} name="bulb-outline" size={18} />
              <Text style={styles.exampleLabel}>{example}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </ScreenScaffold>
  );
}
