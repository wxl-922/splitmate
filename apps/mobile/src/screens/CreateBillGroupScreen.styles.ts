import { createThemedStyles } from '../state/ThemeProvider';

export const useStyles = createThemedStyles((colors) => ({
  section: {
    gap: 12,
  },
  groupScroller: {
    flexGrow: 0,
    marginHorizontal: -20,
  },
  groupList: {
    gap: 10,
    paddingHorizontal: 20,
  },
  group: {
    borderColor: colors.line,
    borderRadius: 18,
    borderWidth: 2,
    gap: 10,
    maxWidth: 220,
    minWidth: 130,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  groupSelected: {
    backgroundColor: colors.surface,
    borderColor: colors.accentInk,
  },
  groupName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
}));
