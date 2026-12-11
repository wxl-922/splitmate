import { StyleSheet } from 'react-native';

import { colors } from '../theme';

export const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    gap: 4,
    paddingBottom: 8,
  },
  status: {
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: '700',
    marginTop: 14,
  },
  net: {
    color: colors.text,
    fontSize: 46,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    letterSpacing: -1,
  },
  receivable: {
    color: colors.receivable,
  },
  payable: {
    color: colors.payable,
  },
  stats: {
    flexDirection: 'row',
    gap: 10,
  },
  stat: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    flex: 1,
    gap: 2,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  statLabel: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  statValue: {
    color: colors.text,
    fontSize: 19,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
  },
  bills: {
    gap: 10,
  },
  billDetail: {
    color: colors.textMuted,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
    fontWeight: '500',
  },
  billNet: {
    color: colors.textMuted,
    fontSize: 17,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
  },
});
