import { useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';

import { AVATAR_OPTIONS } from '../constants';
import type { AppCopy } from '../i18n';
import { createId } from '../lib/id';
import { sharedStyles as styles } from '../styles/sharedStyles';

export type DraftMember = {
  id: string;
  name: string;
  avatar: string;
};

type DraftMembersEditorProps = {
  copy: AppCopy;
  members: DraftMember[];
  onChange: (members: DraftMember[]) => void;
};

export function DraftMembersEditor({ copy, members, onChange }: DraftMembersEditorProps) {
  const [memberName, setMemberName] = useState('');
  const [memberAvatar, setMemberAvatar] = useState(AVATAR_OPTIONS[0]);

  function handleAddMember() {
    const trimmedName = memberName.trim();

    if (!trimmedName) {
      Alert.alert(copy.alertMemberNameNeededTitle, copy.alertMemberNameNeededBody);
      return;
    }

    if (members.some((member) => member.name.toLocaleLowerCase() === trimmedName.toLocaleLowerCase())) {
      Alert.alert(copy.alertDuplicateMemberNameTitle, copy.alertDuplicateMemberNameBody);
      return;
    }

    onChange([
      ...members,
      { id: createId('draft_member'), name: trimmedName, avatar: memberAvatar },
    ]);
    setMemberName('');
    setMemberAvatar(AVATAR_OPTIONS[0]);
  }

  return (
    <View style={styles.memberDraftEditor}>
      <View style={styles.memberComposerRow}>
        <TextInput
          onChangeText={setMemberName}
          onSubmitEditing={handleAddMember}
          placeholder={copy.memberNamePlaceholder}
          placeholderTextColor="#8a8a8a"
          returnKeyType="done"
          style={[styles.textInput, styles.memberComposerInput]}
          value={memberName}
        />
        <Pressable onPress={handleAddMember} style={styles.memberComposerButton}>
          <Text style={styles.memberComposerButtonLabel}>＋</Text>
        </Pressable>
      </View>

      <View style={styles.avatarPicker}>
        {AVATAR_OPTIONS.map((avatar) => (
          <Pressable
            key={avatar}
            onPress={() => setMemberAvatar(avatar)}
            style={[
              styles.avatarChoice,
              memberAvatar === avatar ? styles.avatarChoiceActive : null,
            ]}
          >
            <Text style={styles.avatarChoiceLabel}>{avatar}</Text>
          </Pressable>
        ))}
      </View>

      {members.length === 0 ? (
        <Text style={styles.memberDraftEmpty}>{copy.noMembersYet}</Text>
      ) : (
        <View style={styles.memberDraftList}>
          {members.map((member) => (
            <View key={member.id} style={styles.memberDraftRow}>
              <View style={styles.memberChipCopy}>
                <Text style={styles.memberChipAvatar}>{member.avatar}</Text>
                <Text ellipsizeMode="tail" numberOfLines={1} style={styles.memberChipLabel}>
                  {member.name}
                </Text>
              </View>
              <Pressable
                onPress={() => onChange(members.filter((item) => item.id !== member.id))}
                style={styles.memberDraftRemove}
              >
                <Text style={styles.memberDraftRemoveLabel}>×</Text>
              </Pressable>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
