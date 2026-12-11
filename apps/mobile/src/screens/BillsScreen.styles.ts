import { StyleSheet } from 'react-native';

import { colors } from '../theme';

export const styles = StyleSheet.create({
  month: {
    gap: 10,
  },
  payers: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  payersLabel: {
    color: colors.textMuted,
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
  },
  amount: {
    color: colors.text,
    fontSize: 17,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
  },
});
