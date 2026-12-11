import type { ReactNode } from 'react';
import { Platform, ScrollView, View } from 'react-native';
import { KeyboardAwareScrollView, KeyboardStickyView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { createThemedStyles } from '../state/ThemeProvider';
import { useSharedStyles } from '../styles/sharedStyles';

type ScreenScaffoldProps = {
  children?: ReactNode;
  /** Stays fixed below the scrolling content. */
  footer?: ReactNode;
  /** Lifts the footer above the keyboard, for screens where it submits what is being typed. */
  footerFollowsKeyboard?: boolean;
};

const FOOTER_HEIGHT = 80;

export function ScreenScaffold({
  children,
  footer,
  footerFollowsKeyboard = false,
}: ScreenScaffoldProps) {
  const sharedStyles = useSharedStyles();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const keyboardDismissMode = Platform.OS === 'ios' ? 'interactive' : 'none';
  const contentContainerStyle = [
    sharedStyles.scrollContent,
    footer ? null : { paddingBottom: 32 + insets.bottom },
  ];

  return (
    <View style={styles.screen}>
      {Platform.OS === 'web' ? (
        <ScrollView
          contentContainerStyle={contentContainerStyle}
          contentInsetAdjustmentBehavior="automatic"
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          style={sharedStyles.keyboardArea}
        >
          {children}
        </ScrollView>
      ) : (
        <KeyboardAwareScrollView
          bottomOffset={footerFollowsKeyboard ? FOOTER_HEIGHT + 24 : 24}
          contentContainerStyle={contentContainerStyle}
          extraKeyboardSpace={24}
          keyboardDismissMode={keyboardDismissMode}
          keyboardShouldPersistTaps="handled"
          style={sharedStyles.keyboardArea}
        >
          {children}
        </KeyboardAwareScrollView>
      )}
      {footer ? (
        <KeyboardStickyView
          enabled={footerFollowsKeyboard}
          offset={{ closed: 0, opened: insets.bottom }}
        >
          <View style={[styles.footer, { paddingBottom: 16 + insets.bottom }]}>{footer}</View>
        </KeyboardStickyView>
      ) : null}
    </View>
  );
}

const useStyles = createThemedStyles((colors) => ({
  screen: {
    backgroundColor: colors.background,
    flex: 1,
  },
  footer: {
    backgroundColor: colors.background,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
}));
