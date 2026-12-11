import { useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DEFAULT_AVATAR } from '../lib/avatar';
import { useSplitmate } from '../state/SplitmateProvider';
import { createThemedStyles, useColors } from '../state/ThemeProvider';
import type { Person } from '../types';
import { AvatarPicker } from './AvatarPicker';
import { HeaderIconButton } from './HeaderIconButton';
import { MemberAvatar } from './MemberAvatar';
import { PrimaryButton } from './PrimaryButton';

export type PersonInput = { id?: string; name: string; avatar: string };

type MemberSheetProps = {
  /** The member being edited, or undefined to add new ones. */
  person?: Person;
  /** Returns what is wrong with the input, or null once it is saved. */
  onSave: (input: PersonInput) => string | null;
  onRemove: (id: string) => void;
  /** Why this member has to stay, if there is a reason. */
  removalBlocker?: string;
  onClose: () => void;
};

// Errors and the removal question appear inside the sheet instead of through showDialog,
// because iOS cannot present a second modal on top of this one.
export function MemberSheet({
  person,
  onSave,
  onRemove,
  removalBlocker,
  onClose,
}: MemberSheetProps) {
  const colors = useColors();
  const styles = useStyles();
  const { copy } = useSplitmate();
  const insets = useSafeAreaInsets();
  const inputRef = useRef<TextInput | null>(null);
  const [name, setName] = useState(person?.name ?? '');
  const [avatar, setAvatar] = useState(person?.avatar ?? DEFAULT_AVATAR);
  const [error, setError] = useState<string | null>(null);
  const [isConfirmingRemoval, setIsConfirmingRemoval] = useState(false);

  function handleSave() {
    const nextError = onSave({ id: person?.id, name: name.trim(), avatar });
    setError(nextError);

    if (nextError) {
      return;
    }

    if (person) {
      onClose();
      return;
    }

    // Stays open after adding, since groups are usually entered one after another.
    setName('');
    setAvatar(DEFAULT_AVATAR);
    inputRef.current?.focus();
  }

  function renderRemoval(target: Person) {
    if (removalBlocker) {
      return <Text style={styles.hint}>{removalBlocker}</Text>;
    }

    if (!isConfirmingRemoval) {
      return (
        <Pressable
          accessibilityRole="button"
          onPress={() => setIsConfirmingRemoval(true)}
          style={styles.textButton}
        >
          <Text style={styles.dangerLabel}>{copy.removeMember}</Text>
        </Pressable>
      );
    }

    return (
      <View style={styles.confirmRow}>
        <Pressable
          accessibilityRole="button"
          onPress={() => setIsConfirmingRemoval(false)}
          style={[styles.confirmButton, styles.cancelButton]}
        >
          <Text style={styles.cancelLabel}>{copy.actionCancel}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            onRemove(target.id);
            onClose();
          }}
          style={[styles.confirmButton, styles.dangerButton]}
        >
          <Text style={styles.dangerLabel}>{copy.confirmRemoveMember(target.name)}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <Modal
      animationType="fade"
      navigationBarTranslucent
      onRequestClose={onClose}
      onShow={() => {
        if (!person) {
          inputRef.current?.focus();
        }
      }}
      statusBarTranslucent
      transparent
      visible
    >
      <KeyboardAvoidingView
        behavior="padding"
        style={[styles.backdrop, { paddingTop: insets.top }]}
      >
        <Pressable accessible={false} onPress={onClose} style={StyleSheet.absoluteFill} />
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.headerSpacer} />
            <Text accessibilityRole="header" style={styles.title}>
              {person ? copy.editMember : copy.addMember}
            </Text>
            <HeaderIconButton icon="close" label={copy.done} onPress={onClose} />
          </View>
          <ScrollView
            contentContainerStyle={[styles.content, { paddingBottom: 20 + insets.bottom }]}
            keyboardShouldPersistTaps="handled"
            style={styles.scroller}
          >
            <View style={styles.identity}>
              <MemberAvatar
                avatar={avatar}
                backdrop={colors.raised}
                name={name.trim() || 'A'}
                size={72}
              />
              <TextInput
                accessibilityLabel={copy.memberNamePlaceholder}
                onChangeText={(value) => {
                  setName(value);
                  setError(null);
                }}
                onSubmitEditing={handleSave}
                placeholder={copy.memberNamePlaceholder}
                placeholderTextColor={colors.textMuted}
                ref={inputRef}
                returnKeyType="done"
                style={styles.input}
                submitBehavior="submit"
                value={name}
              />
            </View>
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <AvatarPicker name={name} onChange={setAvatar} value={avatar} />
            {isConfirmingRemoval ? null : (
              <PrimaryButton label={person ? copy.save : copy.add} onPress={handleSave} />
            )}
            {person ? renderRemoval(person) : null}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const useStyles = createThemedStyles((colors) => ({
  backdrop: {
    backgroundColor: colors.backdrop,
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    flexShrink: 1,
    paddingTop: 12,
  },
  // Only scrolls on small phones, where the keyboard leaves too little room.
  scroller: {
    flexGrow: 0,
  },
  content: {
    gap: 16,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    paddingHorizontal: 20,
  },
  headerSpacer: {
    width: 44,
  },
  title: {
    color: colors.text,
    flex: 1,
    fontSize: 18,
    fontWeight: '900',
    textAlign: 'center',
  },
  identity: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 16,
  },
  input: {
    borderBottomColor: colors.line,
    borderBottomWidth: 2,
    color: colors.text,
    flex: 1,
    fontSize: 24,
    fontWeight: '800',
    paddingHorizontal: 0,
    paddingVertical: 8,
  },
  error: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: '700',
  },
  hint: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  textButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  confirmRow: {
    flexDirection: 'row',
    gap: 10,
  },
  confirmButton: {
    alignItems: 'center',
    borderRadius: 18,
    flex: 1,
    justifyContent: 'center',
    minHeight: 54,
    paddingHorizontal: 10,
  },
  cancelButton: {
    backgroundColor: colors.raised,
  },
  dangerButton: {
    borderColor: colors.danger,
    borderWidth: 1.5,
  },
  cancelLabel: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  dangerLabel: {
    color: colors.danger,
    fontSize: 16,
    fontWeight: '800',
  },
}));
