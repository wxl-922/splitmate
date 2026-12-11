import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, TextInput, View } from 'react-native';

import { colors } from '../theme';

type SearchFieldProps = {
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
  autoFocus?: boolean;
};

export function SearchField({ placeholder, value, onChangeText, autoFocus }: SearchFieldProps) {
  return (
    <View style={styles.field}>
      <Ionicons color={colors.textMuted} name="search" size={20} />
      <TextInput
        autoFocus={autoFocus}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        returnKeyType="search"
        style={styles.input}
        value={value}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    alignItems: 'center',
    backgroundColor: colors.sunken,
    borderRadius: 18,
    flexDirection: 'row',
    gap: 10,
    height: 52,
    paddingHorizontal: 16,
  },
  input: {
    color: colors.text,
    flex: 1,
    fontSize: 16,
    height: '100%',
    paddingVertical: 0,
  },
});
