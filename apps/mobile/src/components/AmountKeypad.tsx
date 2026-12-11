import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, Text, View } from 'react-native';

import { KEYPAD_KEYS, type KeypadKey } from '../lib/keypad';
import { useSplitmate } from '../state/SplitmateProvider';
import { createThemedStyles, useColors } from '../state/ThemeProvider';

type AmountKeypadProps = {
  keyHeight: number;
  onKeyPress: (key: KeypadKey) => void;
};

const ROWS = [0, 3, 6, 9].map((start) => KEYPAD_KEYS.slice(start, start + 3));

export function AmountKeypad({ keyHeight, onKeyPress }: AmountKeypadProps) {
  const colors = useColors();
  const styles = useStyles();
  const { copy } = useSplitmate();

  return (
    <View style={styles.keypad}>
      {ROWS.map((row) => (
        <View key={row[0]} style={styles.row}>
          {row.map((key) => (
            <Pressable
              accessibilityLabel={key === 'back' ? copy.deleteDigit : key}
              accessibilityRole="button"
              key={key}
              onPress={() => onKeyPress(key)}
              style={({ pressed }) => [
                styles.key,
                { height: keyHeight },
                pressed ? styles.keyPressed : null,
              ]}
            >
              {key === 'back' ? (
                <Ionicons color={colors.text} name="backspace-outline" size={26} />
              ) : (
                <Text style={styles.keyLabel}>{key}</Text>
              )}
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

const useStyles = createThemedStyles((colors) => ({
  keypad: {
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  key: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 18,
    flex: 1,
    justifyContent: 'center',
  },
  keyPressed: {
    backgroundColor: colors.raised,
  },
  keyLabel: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '600',
  },
}));
