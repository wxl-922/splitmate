import { createThemedStyles } from '../state/ThemeProvider';

export const useStyles = createThemedStyles((colors) => ({
  list: {
    gap: 14,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    gap: 16,
    justifyContent: 'center',
    // Matches a card with avatars, so groups without members are just as tall.
    minHeight: 123,
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  cardPressed: {
    opacity: 0.8,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  name: {
    color: colors.text,
    flex: 1,
    fontSize: 20,
    fontWeight: '700',
  },
  count: {
    color: colors.textSoft,
    fontSize: 14,
    fontWeight: '500',
  },
}));
