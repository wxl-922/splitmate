import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { colors } from '../theme';

type HeaderIconButtonProps = {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
  accent?: boolean;
};

export function HeaderIconButton({ icon, label, onPress, accent = false }: HeaderIconButtonProps) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        accent ? styles.accent : null,
        pressed ? styles.pressed : null,
      ]}
    >
      <Ionicons color={accent ? colors.onAccent : colors.text} name={icon} size={22} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 14,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  accent: {
    backgroundColor: colors.accent,
  },
  pressed: {
    opacity: 0.7,
  },
});
