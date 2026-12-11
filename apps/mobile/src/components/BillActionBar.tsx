import { Pressable, Text, View } from 'react-native';

import { useSplitmate } from '../state/SplitmateProvider';
import { createThemedStyles } from '../state/ThemeProvider';

type BillActionBarProps = {
  onCreateManually: () => void;
  onCreateWithAi: () => void;
};

export function BillActionBar({ onCreateManually, onCreateWithAi }: BillActionBarProps) {
  const styles = useStyles();
  const { copy } = useSplitmate();

  return (
    <View style={styles.bar}>
      <Pressable
        accessibilityRole="button"
        onPress={onCreateManually}
        style={({ pressed }) => [styles.button, styles.primary, pressed ? styles.pressed : null]}
      >
        <Text style={[styles.label, styles.primaryLabel]}>{copy.newBillAction}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        onPress={onCreateWithAi}
        style={({ pressed }) => [styles.button, styles.secondary, pressed ? styles.pressed : null]}
      >
        <Text style={styles.label}>{copy.aiBillShort}</Text>
      </Pressable>
    </View>
  );
}

const useStyles = createThemedStyles((colors) => ({
  bar: {
    flexDirection: 'row',
    gap: 10,
  },
  button: {
    alignItems: 'center',
    borderRadius: 18,
    height: 54,
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: colors.accent,
    flex: 1,
  },
  secondary: {
    backgroundColor: colors.surface,
    minWidth: 120,
    paddingHorizontal: 18,
  },
  pressed: {
    opacity: 0.8,
  },
  label: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '900',
  },
  primaryLabel: {
    color: colors.onAccent,
  },
}));
