import { createThemedStyles } from '../state/ThemeProvider';

export const useStyles = createThemedStyles((colors) => ({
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
}));
