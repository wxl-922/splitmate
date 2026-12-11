import Ionicons from '@expo/vector-icons/Ionicons';
import { TextInput, View } from 'react-native';

import { createThemedStyles, useColors } from '../state/ThemeProvider';

type SearchFieldProps = {
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
  autoFocus?: boolean;
};

export function SearchField({ placeholder, value, onChangeText, autoFocus }: SearchFieldProps) {
  const colors = useColors();
  const styles = useStyles();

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

const useStyles = createThemedStyles((colors) => ({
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
}));
