import { Pressable, Text } from 'react-native';

import { createThemedStyles } from '../state/ThemeProvider';

type PrimaryButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
};

export function PrimaryButton({ label, onPress, disabled = false }: PrimaryButtonProps) {
  const styles = useStyles();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed || disabled ? styles.dimmed : null]}
    >
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const useStyles = createThemedStyles((colors) => ({
  button: {
    alignItems: 'center',
    backgroundColor: colors.accent,
    borderRadius: 18,
    justifyContent: 'center',
    minHeight: 54,
    paddingHorizontal: 16,
  },
  dimmed: {
    opacity: 0.6,
  },
  label: {
    color: colors.onAccent,
    fontSize: 17,
    fontWeight: '900',
  },
}));
