import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { formatCents } from '../lib/money';
import { useSplitmate } from '../state/SplitmateProvider';
import { createThemedStyles, useColors } from '../state/ThemeProvider';
import { NARROW_WIDTH } from '../theme';
import type { EditableAllocation } from '../types';
import { MemberAvatar } from './MemberAvatar';

type MemberAmountGridProps = {
  entries: EditableAllocation[];
  editingMemberId?: string;
  maxRows: 1 | 2;
  onPressMember: (entry: EditableAllocation) => void;
};

const GAP = 8;
const MAX_COLUMNS = 4;
const CHIP_BORDER = 2;
const SCREEN_INSET = 20;
// How far the manual badge sticks out of its chip.
const BADGE_OVERHANG = 7;

/** Scrolls sideways within a fixed number of rows, so the height never depends on the member count. */
export function MemberAmountGrid({
  entries,
  editingMemberId,
  maxRows,
  onPressMember,
}: MemberAmountGridProps) {
  const colors = useColors();
  const styles = useStyles();
  const { copy } = useSplitmate();
  const { width } = useWindowDimensions();
  // Four columns would leave too little room for the amounts on narrow screens.
  const maxColumns = width < NARROW_WIDTH ? MAX_COLUMNS - 1 : MAX_COLUMNS;
  const rowCount = entries.length > maxColumns ? maxRows : 1;
  const columnCount = Math.ceil(entries.length / rowCount);
  const scrolls = columnCount > maxColumns;
  // A sliver of the next column shows that there are more people to the right.
  // Otherwise the columns share the whole width, however few they are.
  const visibleColumns = scrolls ? maxColumns + 0.35 : columnCount;
  const chipWidth =
    (width - SCREEN_INSET * 2 - GAP * (Math.ceil(visibleColumns) - 1)) / visibleColumns;
  const columns: EditableAllocation[][] = [];

  for (let index = 0; index < entries.length; index += rowCount) {
    columns.push(entries.slice(index, index + rowCount));
  }

  return (
    <ScrollView
      contentContainerStyle={styles.columns}
      horizontal
      keyboardShouldPersistTaps="handled"
      scrollEnabled={scrolls}
      showsHorizontalScrollIndicator={false}
      style={styles.scroller}
    >
      {columns.map((column) => (
        <View key={column[0].memberId} style={styles.column}>
          {column.map((entry) => {
            const isEditing = entry.memberId === editingMemberId;

            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: entry.included }}
                key={entry.memberId}
                onPress={() => onPressMember(entry)}
                style={[
                  styles.chip,
                  { width: chipWidth },
                  entry.included ? styles.chipIncluded : null,
                  isEditing ? styles.chipEditing : null,
                ]}
              >
                {entry.included && entry.isManual ? (
                  <View accessible accessibilityLabel={copy.manual} style={styles.manualBadge}>
                    <MaterialCommunityIcons color={colors.background} name="pencil" size={14} />
                  </View>
                ) : null}
                <MemberAvatar avatar={entry.memberAvatar} name={entry.memberName} size={28} />
                <Text
                  numberOfLines={1}
                  style={[styles.name, entry.included ? null : styles.excludedText]}
                >
                  {entry.memberName}
                </Text>
                <Text
                  adjustsFontSizeToFit
                  numberOfLines={1}
                  style={[styles.amount, entry.included ? null : styles.excludedText]}
                >
                  {!entry.included
                    ? '–'
                    : isEditing
                      ? `$${entry.amountInput || '0'}`
                      : formatCents(entry.amountCents)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </ScrollView>
  );
}

const useStyles = createThemedStyles((colors) => ({
  scroller: {
    flexGrow: 0,
    marginHorizontal: -SCREEN_INSET,
    marginTop: -BADGE_OVERHANG,
  },
  columns: {
    gap: GAP,
    paddingHorizontal: SCREEN_INSET,
    // The list clips whatever sticks out of it.
    paddingTop: BADGE_OVERHANG,
  },
  column: {
    gap: GAP,
  },
  chip: {
    alignItems: 'center',
    borderColor: colors.line,
    borderRadius: 18,
    borderWidth: CHIP_BORDER,
    gap: 1,
    height: 86,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  chipIncluded: {
    backgroundColor: colors.surface,
    borderColor: colors.text,
  },
  chipEditing: {
    borderColor: colors.accentInk,
  },
  name: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  // Sits on the corner, so it stays clear of the avatar on narrow chips.
  manualBadge: {
    alignItems: 'center',
    backgroundColor: colors.text,
    borderColor: colors.background,
    borderRadius: 12,
    borderWidth: 2,
    height: 24,
    justifyContent: 'center',
    position: 'absolute',
    right: -(BADGE_OVERHANG + CHIP_BORDER),
    top: -(BADGE_OVERHANG + CHIP_BORDER),
    width: 24,
  },
  amount: {
    color: colors.text,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
  },
  excludedText: {
    color: colors.textMuted,
  },
}));
