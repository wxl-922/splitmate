import { createThemedStyles } from '../state/ThemeProvider';

export const SLOT_SIZE = 76;

export const useStyles = createThemedStyles((colors) => ({
  form: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    gap: 18,
    paddingHorizontal: 18,
    paddingVertical: 20,
  },
  parties: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  slot: {
    alignItems: 'center',
    flex: 1,
    gap: 4,
  },
  slotRing: {
    borderColor: 'transparent',
    borderRadius: SLOT_SIZE,
    borderWidth: 2,
    marginBottom: 4,
    padding: 3,
  },
  slotRingActive: {
    borderColor: colors.accentInk,
  },
  emptySlot: {
    alignItems: 'center',
    borderColor: colors.line,
    borderRadius: SLOT_SIZE / 2,
    borderStyle: 'dashed',
    borderWidth: 2,
    height: SLOT_SIZE,
    justifyContent: 'center',
    width: SLOT_SIZE,
  },
  slotLabel: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  slotName: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '800',
  },
  slotPlaceholder: {
    color: colors.textMuted,
  },
  arrow: {
    height: SLOT_SIZE + 10,
    justifyContent: 'center',
  },
  choiceScroller: {
    flexGrow: 0,
    marginHorizontal: -18,
  },
  choiceList: {
    gap: 4,
    paddingHorizontal: 14,
  },
  choice: {
    alignItems: 'center',
    gap: 6,
    width: 66,
  },
  choiceRing: {
    borderColor: 'transparent',
    borderRadius: 30,
    borderWidth: 2,
    padding: 2,
  },
  choiceRingSelected: {
    borderColor: colors.accentInk,
  },
  choiceDisabled: {
    opacity: 0.35,
  },
  choiceName: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
    maxWidth: '100%',
  },
  amountRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  currency: {
    color: colors.textMuted,
    fontSize: 44,
    fontWeight: '800',
  },
  amountInput: {
    color: colors.text,
    fontSize: 52,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    minWidth: 80,
    paddingHorizontal: 4,
    paddingVertical: 0,
  },
  history: {
    gap: 10,
  },
  historyRow: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 18,
    flexDirection: 'row',
    gap: 12,
    minHeight: 68,
    paddingLeft: 14,
    paddingRight: 8,
    paddingVertical: 12,
  },
  historyCopy: {
    flex: 1,
    gap: 2,
  },
  historyLabel: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  historyDate: {
    color: colors.textMuted,
    fontSize: 13,
  },
  historyAmount: {
    color: colors.text,
    fontSize: 17,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
  },
  deleteButton: {
    alignItems: 'center',
    height: 44,
    justifyContent: 'center',
    marginLeft: -6,
    width: 44,
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: '700',
  },
}));
