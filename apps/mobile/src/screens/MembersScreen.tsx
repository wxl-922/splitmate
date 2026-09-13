import { useFocusEffect } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';
import { useCallback, useEffect } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { AVATAR_OPTIONS } from '../constants';
import { ScreenScaffold } from '../components/ScreenScaffold';
import { SectionCard } from '../components/SectionCard';
import type { RootStackParamList } from '../navigation/types';
import { useSplitmate } from '../state/SplitmateProvider';
import { styles } from './MembersScreen.styles';

type MembersScreenProps = StackScreenProps<RootStackParamList, 'Members'>;

export function MembersScreen({ route }: MembersScreenProps) {
  const {
    groupDetail,
    memberName,
    memberAvatar,
    editingMemberId,
    setMemberName,
    setMemberAvatar,
    loadGroup,
    resetMemberForm,
    handleAddMember,
    handleStartEditMember,
    isMemberReferenced,
    confirmRemoveMember,
    copy,
  } = useSplitmate();
  const { groupId } = route.params;

  useFocusEffect(
    useCallback(() => {
      loadGroup(groupId);
    }, [groupId])
  );

  useEffect(() => {
    return resetMemberForm;
  }, []);

  if (!groupDetail || groupDetail.group.id !== groupId) {
    return <ScreenScaffold />;
  }

  return (
    <ScreenScaffold>
      <SectionCard
        hideBottomDivider={groupDetail.members.length > 0}
        title={copy.membersSectionTitle}
      >
        <View style={styles.memberInputRow}>
          <TextInput
            onChangeText={setMemberName}
            placeholder={copy.memberNamePlaceholder}
            placeholderTextColor="#8a8a8a"
            style={[styles.textInput, styles.memberNameInput]}
            value={memberName}
          />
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
        </View>
        <View style={styles.memberFormActions}>
          <Pressable onPress={() => handleAddMember(groupId)} style={[styles.primaryButton, styles.memberPrimaryButton]}>
            <Text style={styles.primaryButtonLabel}>
              {editingMemberId ? copy.saveMember : copy.addMember}
            </Text>
          </Pressable>
          {editingMemberId ? (
            <Pressable onPress={resetMemberForm} style={styles.secondaryActionButton}>
              <Text style={styles.secondaryActionButtonLabel}>{copy.cancel}</Text>
            </Pressable>
          ) : null}
        </View>
        <View style={styles.memberChipRow}>
          {groupDetail.members.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateTitle}>{copy.noMembersYet}</Text>
              {/* Future helper copy: Add the people in this group before you start creating bills. */}
            </View>
          ) : (
            groupDetail.members.map((member) => (
              <View key={member.id} style={styles.memberChip}>
                <Pressable
                  onPress={() => handleStartEditMember(member.id, member.name, member.avatar)}
                  style={styles.memberChipCopy}
                >
                  <Text style={styles.memberChipAvatar}>{member.avatar}</Text>
                  <Text ellipsizeMode="tail" numberOfLines={1} style={styles.memberChipLabel}>
                    {member.name}
                  </Text>
                </Pressable>
                <Pressable
                  disabled={isMemberReferenced(member.id)}
                  onPress={() => confirmRemoveMember(member.id, member.name, groupId)}
                  style={[
                    styles.memberChipRemove,
                    isMemberReferenced(member.id) ? styles.memberChipRemoveDisabled : null,
                  ]}
                >
                  <Text style={styles.memberChipRemoveLabel}>-</Text>
                </Pressable>
              </View>
            ))
          )}
        </View>
      </SectionCard>
    </ScreenScaffold>
  );
}
