import { createThemedStyles } from '../state/ThemeProvider';

export const useStyles = createThemedStyles((colors) => ({
  totalRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  total: {
    color: colors.text,
    flex: 1,
    fontSize: 46,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    letterSpacing: -1,
  },
  membersLink: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 14,
    flexDirection: 'row',
    gap: 4,
    height: 44,
    paddingLeft: 14,
    paddingRight: 10,
  },
  membersLinkLabel: {
    color: colors.textSoft,
    fontSize: 14,
    fontWeight: '700',
  },
  panel: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    paddingBottom: 6,
    paddingHorizontal: 18,
    paddingTop: 12,
  },
  legend: {
    flexDirection: 'row',
  },
  // Stands in for the axis, so both labels start where the bars do.
  legendAxis: {
    width: 2,
  },
  // The labels may run past their half, which is narrow on small phones.
  legendLabel: {
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 22,
  },
  payableLabel: {
    color: colors.payable,
    marginLeft: -60,
    paddingRight: 8,
    textAlign: 'right',
  },
  receivableLabel: {
    color: colors.receivable,
    marginRight: -60,
    paddingLeft: 8,
  },
  balanceRow: {
    alignItems: 'center',
    flexDirection: 'row',
    height: 44,
  },
  balanceMember: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 5,
    paddingRight: 6,
  },
  balanceName: {
    color: colors.text,
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
  },
  balanceChart: {
    flex: 1,
    flexDirection: 'row',
    height: '100%',
  },
  balanceHalf: {
    flex: 1,
    justifyContent: 'center',
  },
  payableHalf: {
    alignItems: 'flex-end',
  },
  balanceAxis: {
    backgroundColor: colors.line,
    width: 2,
  },
  bar: {
    height: 24,
    minWidth: 3,
  },
  payableBar: {
    backgroundColor: colors.payable,
    borderBottomLeftRadius: 12,
    borderTopLeftRadius: 12,
  },
  receivableBar: {
    backgroundColor: colors.receivable,
    borderBottomRightRadius: 12,
    borderTopRightRadius: 12,
  },
  balanceAmount: {
    color: colors.text,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    textAlign: 'right',
  },
  panelToggle: {
    alignItems: 'center',
    height: 44,
    justifyContent: 'center',
  },
  section: {
    gap: 8,
  },
  sectionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    color: colors.text,
    flex: 1,
    fontSize: 17,
    fontWeight: '900',
  },
  link: {
    justifyContent: 'center',
    minHeight: 44,
  },
  linkLabel: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '700',
  },
  transferRow: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 18,
    flexDirection: 'row',
    gap: 8,
    minHeight: 56,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  transferRowPressed: {
    opacity: 0.8,
  },
  transferLabel: {
    color: colors.textSoft,
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  transferAmount: {
    color: colors.text,
    fontSize: 17,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
  },
  moreButton: {
    alignItems: 'center',
    borderColor: colors.line,
    borderRadius: 18,
    borderWidth: 1.5,
    height: 44,
    justifyContent: 'center',
  },
  moreButtonLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  billScroller: {
    marginHorizontal: -20,
  },
  billList: {
    gap: 10,
    paddingHorizontal: 20,
  },
  billCard: {
    borderColor: colors.line,
    borderRadius: 18,
    borderWidth: 1.5,
    gap: 2,
    paddingHorizontal: 13,
    paddingVertical: 10,
    width: 142,
  },
  billAmount: {
    color: colors.text,
    fontSize: 20,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
  },
  billName: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  billMeta: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  billDate: {
    color: colors.textMuted,
    fontSize: 12,
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: '700',
  },
}));
