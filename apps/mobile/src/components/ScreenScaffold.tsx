import type { ReactNode } from 'react';
import { Platform, ScrollView } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { sharedStyles as styles } from '../styles/sharedStyles';

type ScreenScaffoldProps = {
  children?: ReactNode;
};

export function ScreenScaffold({ children }: ScreenScaffoldProps) {
  const keyboardDismissMode = Platform.OS === 'ios' ? 'interactive' : 'none';

  if (Platform.OS === 'web') {
    return (
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        contentInsetAdjustmentBehavior="automatic"
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        style={styles.keyboardArea}
      >
        {children}
      </ScrollView>
    );
  }

  return (
    <KeyboardAwareScrollView
      bottomOffset={24}
      contentContainerStyle={styles.scrollContent}
      extraKeyboardSpace={24}
      keyboardDismissMode={keyboardDismissMode}
      keyboardShouldPersistTaps="handled"
      style={styles.keyboardArea}
    >
      {children}
    </KeyboardAwareScrollView>
  );
}
