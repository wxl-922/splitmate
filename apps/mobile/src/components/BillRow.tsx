import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { formatMonthLabel } from '../lib/date';
import { useSplitmate } from '../state/SplitmateProvider';
import { createThemedStyles } from '../state/ThemeProvider';
import type { Bill } from '../types';

type BillRowProps = {
  bill: Pick<Bill, 'name' | 'billDate'>;
  /** The line under the bill's name. */
  detail: ReactNode;
  amount: ReactNode;
  onPress: () => void;
};

export function BillRow({ bill, detail, amount, onPress }: BillRowProps) {
  const styles = useStyles();
  const { language } = useSplitmate();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed ? styles.pressed : null]}
    >
      <View style={styles.date}>
        <Text style={styles.day}>{new Date(bill.billDate).getDate()}</Text>
        <Text style={styles.month}>{formatMonthLabel(bill.billDate, language)}</Text>
      </View>
      <View style={styles.copy}>
        <Text numberOfLines={1} style={styles.name}>
          {bill.name}
        </Text>
        {detail}
      </View>
      {amount}
    </Pressable>
  );
}

const useStyles = createThemedStyles((colors) => ({
  row: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 18,
    flexDirection: 'row',
    gap: 14,
    minHeight: 76,
    paddingLeft: 12,
    paddingRight: 18,
    paddingVertical: 12,
  },
  pressed: {
    opacity: 0.8,
  },
  date: {
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: 14,
    height: 52,
    justifyContent: 'center',
    width: 52,
  },
  day: {
    color: colors.text,
    fontSize: 20,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    lineHeight: 24,
  },
  month: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  copy: {
    flex: 1,
    gap: 5,
  },
  name: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
}));
