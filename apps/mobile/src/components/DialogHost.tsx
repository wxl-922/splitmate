import { useEffect, useState } from 'react';
import { Keyboard, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { type DialogButton, type DialogContent, subscribeToDialogs } from '../lib/dialog';
import { useSplitmate } from '../state/SplitmateProvider';
import { createThemedStyles } from '../state/ThemeProvider';

/** Renders whatever `showDialog` asks for. Mounted once, at the root of the app. */
export function DialogHost() {
  const styles = useStyles();
  const { copy } = useSplitmate();
  const [content, setContent] = useState<DialogContent | null>(null);
  // Separate from the content, which has to stay rendered while the dialog fades out.
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    return subscribeToDialogs((nextContent) => {
      Keyboard.dismiss();
      setContent(nextContent);
      setIsVisible(true);
    });
  }, []);

  if (!content) {
    return null;
  }

  const buttons: DialogButton[] = content.buttons ?? [{ text: copy.ok }];

  function handlePress(button?: DialogButton) {
    if (!isVisible) {
      return;
    }

    setIsVisible(false);
    button?.onPress?.();
  }

  function handleDismiss() {
    handlePress(buttons.find((button) => button.style === 'cancel'));
  }

  return (
    <Modal
      animationType="fade"
      navigationBarTranslucent
      onRequestClose={handleDismiss}
      statusBarTranslucent
      transparent
      visible={isVisible}
    >
      <View style={styles.backdrop}>
        <Pressable accessible={false} onPress={handleDismiss} style={StyleSheet.absoluteFill} />
        <View accessibilityViewIsModal style={styles.card}>
          <View style={styles.copy}>
            <Text accessibilityRole="header" style={styles.title}>
              {content.title}
            </Text>
            <Text style={styles.message}>{content.message}</Text>
          </View>
          <View style={styles.buttons}>
            {buttons.map((button) => (
              <Pressable
                accessibilityRole="button"
                key={button.text}
                onPress={() => handlePress(button)}
                style={({ pressed }) => [
                  styles.button,
                  button.style ? styles[button.style] : styles.primary,
                  pressed ? styles.pressed : null,
                ]}
              >
                <Text
                  style={[
                    styles.buttonLabel,
                    button.style ? styles[`${button.style}Label`] : styles.primaryLabel,
                  ]}
                >
                  {button.text}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const useStyles = createThemedStyles((colors) => ({
  backdrop: {
    alignItems: 'center',
    backgroundColor: colors.backdrop,
    flex: 1,
    justifyContent: 'center',
    padding: 28,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    gap: 22,
    maxWidth: 420,
    padding: 22,
    width: '100%',
  },
  copy: {
    gap: 8,
  },
  title: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '900',
  },
  message: {
    color: colors.textSoft,
    fontSize: 15,
    lineHeight: 22,
  },
  buttons: {
    flexDirection: 'row',
    gap: 10,
  },
  button: {
    alignItems: 'center',
    borderRadius: 18,
    flex: 1,
    justifyContent: 'center',
    minHeight: 50,
    paddingHorizontal: 12,
  },
  primary: {
    backgroundColor: colors.accent,
  },
  cancel: {
    backgroundColor: colors.raised,
  },
  destructive: {
    borderColor: colors.danger,
    borderWidth: 1.5,
  },
  pressed: {
    opacity: 0.8,
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: '800',
  },
  primaryLabel: {
    color: colors.onAccent,
  },
  cancelLabel: {
    color: colors.text,
  },
  destructiveLabel: {
    color: colors.danger,
  },
}));
