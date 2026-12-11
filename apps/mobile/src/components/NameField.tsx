import { StyleSheet, TextInput } from 'react-native';

import { colors } from '../theme';

type NameFieldProps = {
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
  autoFocus?: boolean;
};

/** A name written the way it will appear as a title, rather than in a form box. */
export function NameField({ placeholder, value, onChangeText, autoFocus }: NameFieldProps) {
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

const styles = StyleSheet.create({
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
});
