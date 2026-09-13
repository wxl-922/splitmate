import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { formatCents } from '../lib/money';
import { sharedStyles as styles } from '../styles/sharedStyles';
import { useSplitmate } from '../state/SplitmateProvider';
import type { EditableAllocation } from '../types';
import { sumIncluded } from '../utils/display';
import { MemberAvatar } from './MemberAvatar';
import { SectionCard } from './SectionCard';

type AllocationSectionProps = {
  title: string;
  subtitle?: string;
  entries: EditableAllocation[];
  totalCents: number;
  onReset: () => void;
  onAddMember: (memberId: string) => void;
  onRemoveMember: (memberId: string) => void;
  onAmountChange: (memberId: string, nextValue: string) => void;
  onAmountFocus: (memberId: string) => void;
  onAmountBlur: () => void;
};

export function AllocationSection({
  title,
  subtitle,
  entries,
  totalCents,
  onReset,
  onAddMember,
  onRemoveMember,
  onAmountChange,
  onAmountFocus,
  onAmountBlur,
}: AllocationSectionProps) {
  void subtitle;

  const { copy } = useSplitmate();
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const includedEntries = entries.filter((entry) => entry.included);
  const availableEntries = entries.filter((entry) => !entry.included);

  return (
    <SectionCard
      hideBottomDivider={includedEntries.length > 0}
      title={title}
      action={
        <View style={styles.cardActions}>
          <Pressable onPress={onReset} style={styles.ghostButton}>
            <Text style={styles.ghostButtonLabel}>{copy.resetEven}</Text>
          </Pressable>
          <Pressable
            onPress={() => setIsPickerOpen((current) => !current)}
            style={styles.iconButton}
          >
            <Text style={styles.iconButtonLabel}>+</Text>
          </Pressable>
        </View>
      }
    >
      <View style={styles.inlineStatRow}>
        <Text style={styles.inlineStatLabel}>{copy.currentTotal}</Text>
        <Text style={styles.inlineStatValue}>
          {formatCents(sumIncluded(entries))} / {formatCents(totalCents)}
        </Text>
      </View>
      {isPickerOpen ? (
        <View style={styles.selectorWrap}>
          <Text style={styles.selectorTitle}>{copy.addPeopleToSection}</Text>
          <View style={styles.selectorChipRow}>
            {availableEntries.length === 0 ? (
              <>
                {/* Future helper copy: Everyone in the group is already included. */}
              </>
            ) : (
              availableEntries.map((entry) => (
                <Pressable
                  key={`${title}-add-${entry.memberId}`}
                  onPress={() => {
                    onAddMember(entry.memberId);
                  }}
                  style={styles.selectorChip}
                >
                  <Text ellipsizeMode="tail" numberOfLines={1} style={styles.selectorChipLabel}>
                    {entry.memberAvatar} {entry.memberName}
                  </Text>
                </Pressable>
              ))
            )}
          </View>
        </View>
      ) : null}
      <View style={styles.allocationList}>
        {includedEntries.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateTitle}>{copy.noOneSelected}</Text>
            {/* Future helper copy: Use the `+` button to choose the people included in this bill section. */}
          </View>
        ) : (
          includedEntries.map((entry) => (
            <View key={`${title}-${entry.memberId}`} style={styles.allocationRow}>
              <View style={styles.memberToggle}>
                <MemberAvatar avatar={entry.memberAvatar} />
                <View style={styles.memberToggleCopy}>
                  <Text ellipsizeMode="tail" numberOfLines={1} style={styles.memberName}>
                    {entry.memberName}
                  </Text>
                  <Text style={styles.memberMeta}>{entry.isManual ? copy.manual : copy.auto}</Text>
                </View>
                <Pressable onPress={() => onRemoveMember(entry.memberId)} style={styles.removeButton}>
                  <Text style={styles.removeButtonLabel}>-</Text>
                </Pressable>
              </View>
              <TextInput
                editable
                keyboardType="decimal-pad"
                onBlur={onAmountBlur}
                onChangeText={(value) => onAmountChange(entry.memberId, value)}
                onFocus={() => onAmountFocus(entry.memberId)}
                style={styles.amountInput}
                value={entry.amountInput}
              />
            </View>
          ))
        )}
      </View>
    </SectionCard>
  );
}
