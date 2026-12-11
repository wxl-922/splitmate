import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme';

export function SettingsList({ children }: { children: ReactNode }) {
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
      {value ? <Text style={styles.value}>{value}</Text> : null}
      {danger ? null : <Ionicons color={colors.textMuted} name="chevron-forward" size={18} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
  label: {
    color: colors.text,
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
  },
  danger: {
    color: colors.danger,
  },
  value: {
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: '700',
  },
});
