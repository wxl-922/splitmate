import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, Text, View } from 'react-native';

import { createThemedStyles, useColors } from '../state/ThemeProvider';
import { palettes, type Colors, type ThemeName } from '../theme';

type ThemeCardProps = {
  theme: ThemeName;
  label: string;
  selected: boolean;
  onPress: () => void;
};

/** A theme to choose, shown as a miniature of a group's screen in that theme's colors. */
export function ThemeCard({ theme, label, selected, onPress }: ThemeCardProps) {
  const colors = useColors();
  const styles = useStyles();

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed ? styles.pressed : null]}
    >
      <View style={[styles.ring, selected ? styles.ringSelected : null]}>
        <Miniature palette={palettes[theme]} />
      </View>
      <View style={styles.caption}>
        <Ionicons
          color={selected ? colors.accentInk : colors.textMuted}
          name={selected ? 'checkmark-circle' : 'ellipse-outline'}
          size={22}
        />
        <Text style={[styles.label, selected ? styles.labelSelected : null]}>{label}</Text>
      </View>
    </Pressable>
  );
}

// Each row is a member's balance: how far their bar reaches left of center for what they
// owe, or right of it for what they are owed.
const BALANCES = [
  { key: 'receivable', width: '44%' },
  { key: 'payable', width: '30%' },
  { key: 'payable', width: '14%' },
] as const;

function Miniature({ palette }: { palette: Colors }) {
  const styles = useStyles();

  return (
    <View style={[styles.screen, { backgroundColor: palette.background }]}>
      <View style={styles.body}>
        <View style={[styles.total, { backgroundColor: palette.text }]} />
        <View style={[styles.panel, { backgroundColor: palette.surface }]}>
          {BALANCES.map(({ key, width }, index) => (
            <View key={index} style={styles.balance}>
              <View
                style={[
                  styles.bar,
                  { backgroundColor: palette[key], width },
                  key === 'receivable' ? styles.barRight : styles.barLeft,
                ]}
              />
            </View>
          ))}
          <View style={[styles.axis, { backgroundColor: palette.line }]} />
        </View>
        <View style={[styles.action, { backgroundColor: palette.accent }]} />
      </View>
      <View style={[styles.tabs, { backgroundColor: palette.sunken }]}>
        <View style={[styles.tab, { backgroundColor: palette.accentInk }]} />
        <View style={[styles.tab, { backgroundColor: palette.line }]} />
        <View style={[styles.tab, { backgroundColor: palette.line }]} />
      </View>
    </View>
  );
}

const useStyles = createThemedStyles((colors) => ({
  card: {
    flex: 1,
    gap: 10,
  },
  pressed: {
    opacity: 0.8,
  },
  ring: {
    borderColor: colors.line,
    borderRadius: 22,
    borderWidth: 2,
    padding: 4,
  },
  ringSelected: {
    borderColor: colors.accentInk,
  },
  caption: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'center',
  },
  label: {
    color: colors.textMuted,
    fontSize: 16,
    fontWeight: '700',
  },
  labelSelected: {
    color: colors.text,
  },
  screen: {
    borderRadius: 16,
    height: 176,
    overflow: 'hidden',
  },
  body: {
    flex: 1,
    gap: 10,
    padding: 14,
  },
  total: {
    borderRadius: 5,
    height: 14,
    width: '58%',
  },
  panel: {
    borderRadius: 10,
    flex: 1,
    gap: 7,
    justifyContent: 'center',
  },
  balance: {
    height: 8,
  },
  bar: {
    borderRadius: 4,
    height: 8,
    position: 'absolute',
  },
  barLeft: {
    right: '50%',
  },
  barRight: {
    left: '50%',
  },
  axis: {
    bottom: 10,
    left: '50%',
    marginLeft: -0.5,
    position: 'absolute',
    top: 10,
    width: 1,
  },
  action: {
    borderRadius: 8,
    height: 20,
  },
  tabs: {
    alignItems: 'center',
    flexDirection: 'row',
    height: 24,
    justifyContent: 'space-around',
  },
  tab: {
    borderRadius: 4,
    height: 8,
    width: 8,
  },
}));
