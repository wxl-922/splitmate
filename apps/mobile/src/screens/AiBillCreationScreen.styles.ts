import { createThemedStyles } from '../state/ThemeProvider';

export const useStyles = createThemedStyles((colors) => ({
  prompt: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '900',
  },
  input: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    color: colors.text,
    fontSize: 18,
    lineHeight: 26,
    minHeight: 150,
    padding: 18,
  },
  examples: {
    gap: 8,
  },
  example: {
    alignItems: 'center',
    borderColor: colors.line,
    borderRadius: 18,
    borderWidth: 1.5,
    flexDirection: 'row',
    gap: 10,
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  exampleLabel: {
    color: colors.textSoft,
    flex: 1,
    fontSize: 15,
    lineHeight: 21,
  },
  unavailable: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 22,
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 28,
  },
  unavailableMessage: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 23,
    textAlign: 'center',
  },
  error: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: '700',
  },
  draft: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    gap: 18,
    padding: 20,
  },
  draftHeader: {
    alignItems: 'center',
    gap: 2,
  },
  draftName: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  draftTotal: {
    color: colors.text,
    fontSize: 46,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    letterSpacing: -1,
  },
  draftDate: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '500',
  },
  participants: {
    gap: 10,
  },
  participantsTitle: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  participant: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  participantName: {
    color: colors.text,
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
  },
  participantAmount: {
    color: colors.text,
    fontSize: 16,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
  },
  retry: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  retryLabel: {
    color: colors.textSoft,
    fontSize: 15,
    fontWeight: '700',
  },
}));
