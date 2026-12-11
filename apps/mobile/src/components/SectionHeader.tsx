import { Text, View } from 'react-native';

import { createThemedStyles } from '../state/ThemeProvider';

type SectionHeaderProps = {
  title: string;
  value?: string;
};

export function SectionHeader({ title, value }: SectionHeaderProps) {
  const styles = useStyles();

  return (
    <View style={styles.row}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {value ? <Text style={styles.value}>{value}</Text> : null}
    </View>
  );
}

const useStyles = createThemedStyles((colors) => ({
  row: {
    alignItems: 'baseline',
    flexDirection: 'row',
    gap: 12,
  },
  title: {
    color: colors.text,
    flex: 1,
    fontSize: 17,
    fontWeight: '900',
  },
  value: {
    color: colors.textMuted,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
    fontWeight: '700',
  },
}));
