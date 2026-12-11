import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { createThemedStyles, useColors } from '../state/ThemeProvider';

export function SettingsList({ children }: { children: ReactNode }) {
  const styles = useStyles();

  return <View style={styles.list}>{children}</View>;
}

type SettingsRowProps = {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  value?: string;
  danger?: boolean;
  onPress: () => void;
};

export function SettingsRow({ icon, label, value, danger = false, onPress }: SettingsRowProps) {
  const colors = useColors();
  const styles = useStyles();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed ? styles.pressed : null]}
    >
      <View style={styles.icon}>
        <Ionicons color={danger ? colors.danger : colors.text} name={icon} size={20} />
      </View>
      <Text style={[styles.label, danger ? styles.danger : null]}>{label}</Text>
      {value ? (
        <Text ellipsizeMode="middle" numberOfLines={1} style={styles.value}>
          {value}
        </Text>
      ) : null}
      {danger ? null : <Ionicons color={colors.textMuted} name="chevron-forward" size={18} />}
    </Pressable>
  );
}

type SettingsOptionProps = {
  /** A character or two that stands for the option, in place of an icon. */
  glyph: string;
  label: string;
  selected: boolean;
  onPress: () => void;
};

/** One of several choices, with a check mark on the current one. */
export function SettingsOption({ glyph, label, selected, onPress }: SettingsOptionProps) {
  const colors = useColors();
  const styles = useStyles();

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed ? styles.pressed : null]}
    >
      <View style={styles.icon}>
        <Text allowFontScaling={false} style={styles.glyph}>
          {glyph}
        </Text>
      </View>
      <Text style={styles.label}>{label}</Text>
      {selected ? <Ionicons color={colors.accentInk} name="checkmark-circle" size={24} /> : null}
    </Pressable>
  );
}

const useStyles = createThemedStyles((colors) => ({
  list: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    overflow: 'hidden',
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 14,
    minHeight: 64,
    paddingHorizontal: 16,
  },
  pressed: {
    backgroundColor: colors.raised,
  },
  icon: {
    alignItems: 'center',
    backgroundColor: colors.raised,
    borderRadius: 12,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  glyph: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  label: {
    color: colors.text,
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
  },
  danger: {
    color: colors.danger,
  },
  // Long values, such as a model name, give way to the label.
  value: {
    color: colors.textMuted,
    flexShrink: 1,
    maxWidth: '50%',
    fontSize: 15,
    fontWeight: '700',
  },
}));
