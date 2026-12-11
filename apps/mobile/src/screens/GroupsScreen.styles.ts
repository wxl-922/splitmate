import { createThemedStyles } from '../state/ThemeProvider';

export const useStyles = createThemedStyles((colors) => ({
  list: {
    gap: 14,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    gap: 14,
    paddingHorizontal: 20,
    paddingVertical: 22,
  },
  cardPressed: {
    opacity: 0.8,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 14,
  },
  name: {
    color: colors.text,
    flex: 1,
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 28,
  },
  amount: {
    color: colors.text,
    fontSize: 22,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
  },
  stat: {
    alignItems: 'baseline',
    flexDirection: 'row',
    gap: 6,
  },
  statValue: {
    color: colors.text,
    fontSize: 28,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    lineHeight: 36,
  },
  statUnit: {
    color: colors.textSoft,
    fontSize: 14,
    fontWeight: '500',
  },
  status: {
    alignItems: 'flex-end',
    flex: 1,
  },
  statusPill: {
    backgroundColor: colors.accent,
    borderRadius: 14,
    overflow: 'hidden',
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  statusPillLabel: {
    color: colors.onAccent,
    fontSize: 13,
    fontWeight: '700',
  },
  statusLabel: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
}));
