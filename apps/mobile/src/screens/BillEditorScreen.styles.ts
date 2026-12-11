import { createThemedStyles } from '../state/ThemeProvider';

export const useStyles = createThemedStyles((colors) => ({
  screen: {
    backgroundColor: colors.background,
    flex: 1,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    minHeight: 64,
    paddingHorizontal: 20,
  },
  headerCopy: {
    alignItems: 'center',
    flex: 1,
  },
  headerSpacer: {
    width: 44,
  },
  nameInput: {
    alignSelf: 'stretch',
    borderBottomColor: colors.line,
    borderBottomWidth: 1,
    color: colors.text,
    fontSize: 19,
    fontWeight: '900',
    paddingHorizontal: 0,
    paddingVertical: 4,
    textAlign: 'center',
  },
  dateButton: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  dateLabel: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '500',
  },
  body: {
    flex: 1,
  },
  bodyContent: {
    flexGrow: 1,
    gap: 8,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 2,
  },
  total: {
    color: colors.text,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    letterSpacing: -2,
    textAlign: 'center',
  },
  totalInactive: {
    color: colors.textMuted,
  },
  noteRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 20,
    minHeight: 40,
  },
  note: {
    color: colors.text,
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
  },
  noteWarning: {
    color: colors.accentInk,
  },
  noteAction: {
    justifyContent: 'center',
    minHeight: 40,
  },
  noteActionLabel: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '700',
  },
  noteActionStrong: {
    color: colors.text,
  },
  noteActionAccent: {
    color: colors.accentInk,
  },
  footer: {
    gap: 8,
    paddingHorizontal: 20,
  },
  saveButton: {
    alignItems: 'center',
    backgroundColor: colors.accent,
    borderRadius: 18,
    justifyContent: 'center',
  },
  saveButtonLabel: {
    color: colors.onAccent,
    fontSize: 17,
    fontWeight: '900',
  },
}));
