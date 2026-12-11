import { TextInput } from 'react-native';

import { createThemedStyles, useColors } from '../state/ThemeProvider';

type NameFieldProps = {
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
  autoFocus?: boolean;
};

/** A name written the way it will appear as a title, rather than in a form box. */
export function NameField({ placeholder, value, onChangeText, autoFocus }: NameFieldProps) {
  const colors = useColors();
  const styles = useStyles();

  return (
    <TextInput
      accessibilityLabel={placeholder}
      autoFocus={autoFocus}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={colors.textMuted}
      returnKeyType="done"
      style={styles.input}
      value={value}
    />
  );
}

const useStyles = createThemedStyles((colors) => ({
  input: {
    borderBottomColor: colors.line,
    borderBottomWidth: 2,
    color: colors.text,
    fontSize: 30,
    fontWeight: '900',
    // Fixed, because Chinese and Latin text would otherwise differ in height.
    height: 64,
    paddingBottom: 12,
    paddingHorizontal: 0,
    paddingTop: 8,
  },
}));
