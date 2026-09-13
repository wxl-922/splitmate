import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';
import { useCallback, useLayoutEffect, useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';

import { AVATAR_OPTIONS } from '../constants';
import { ScreenScaffold } from '../components/ScreenScaffold';
import { SectionCard } from '../components/SectionCard';
import {
  createSavedGroupMember,
  getSavedGroupDetail,
  removeSavedGroupMember,
  savedGroupMemberNameExists,
  updateSavedGroupMember,
} from '../lib/repository';
import type { RootStackParamList } from '../navigation/types';
import { useSplitmate } from '../state/SplitmateProvider';
import { sharedStyles as styles } from '../styles/sharedStyles';
import type { SavedGroupDetail } from '../types';

type SavedGroupDetailScreenProps = StackScreenProps<RootStackParamList, 'SavedGroupDetail'>;

export function SavedGroupDetailScreen({ navigation, route }: SavedGroupDetailScreenProps) {
  const { savedGroupId } = route.params;
  const { refreshSavedGroups, copy } = useSplitmate();
  const [detail, setDetail] = useState<SavedGroupDetail | null>(null);
  const [memberName, setMemberName] = useState('');
  const [memberAvatar, setMemberAvatar] = useState(AVATAR_OPTIONS[0]);
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);

  const refresh = useCallback(() => {
    const nextDetail = getSavedGroupDetail(savedGroupId);
    setDetail(nextDetail);
    if (nextDetail) {
      navigation.setParams({ savedGroupName: nextDetail.group.name });
    }
    refreshSavedGroups();
  }, [navigation, savedGroupId]);

  useFocusEffect(refresh);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable
          accessibilityLabel={copy.savedGroupSettings}
          accessibilityRole="button"
          onPress={() =>
            navigation.navigate('SavedGroupSettings', {
              savedGroupId,
              savedGroupName: detail?.group.name ?? route.params.savedGroupName,
            })
          }
          style={styles.headerMoreButton}
        >
          <Ionicons color="#111111" name="ellipsis-horizontal" size={24} />
        </Pressable>
      ),
    });
  }, [
    copy.savedGroupSettings,
    detail?.group.name,
    navigation,
    route.params.savedGroupName,
    savedGroupId,
  ]);

  function resetMemberForm() {
    setMemberName('');
    setMemberAvatar(AVATAR_OPTIONS[0]);
    setEditingMemberId(null);
  }

  function handleSaveMember() {
    const trimmedName = memberName.trim();

    if (!trimmedName) {
      Alert.alert(copy.alertMemberNameNeededTitle, copy.alertMemberNameNeededBody);
      return;
    }

    if (savedGroupMemberNameExists(savedGroupId, trimmedName, editingMemberId ?? undefined)) {
      Alert.alert(copy.alertDuplicateMemberNameTitle, copy.alertDuplicateSavedGroupMemberBody);
      return;
    }

    if (editingMemberId) {
      updateSavedGroupMember(editingMemberId, savedGroupId, trimmedName, memberAvatar);
    } else {
      createSavedGroupMember(savedGroupId, trimmedName, memberAvatar);
    }

    resetMemberForm();
    refresh();
  }

  function handleRemoveMember(memberId: string, name: string) {
    Alert.alert(copy.alertRemoveMemberTitle, copy.alertRemoveSavedGroupMemberBody(name), [
      { text: copy.actionCancel, style: 'cancel' },
      {
        text: copy.actionRemove,
        style: 'destructive',
        onPress: () => {
          removeSavedGroupMember(memberId, savedGroupId);
          if (editingMemberId === memberId) {
            resetMemberForm();
          }
          refresh();
        },
      },
    ]);
  }

  if (!detail) {
    return <ScreenScaffold />;
  }

  return (
    <ScreenScaffold>
      <SectionCard
        hideBottomDivider={detail.members.length > 0}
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
          <Pressable onPress={handleSaveMember} style={[styles.primaryButton, styles.memberPrimaryButton]}>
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
          {detail.members.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateTitle}>{copy.noMembersYet}</Text>
            </View>
          ) : (
            detail.members.map((member) => (
              <View key={member.id} style={styles.memberChip}>
                <Pressable
                  onPress={() => {
                    setEditingMemberId(member.id);
                    setMemberName(member.name);
                    setMemberAvatar(member.avatar);
                  }}
                  style={styles.memberChipCopy}
                >
                  <Text style={styles.memberChipAvatar}>{member.avatar}</Text>
                  <Text ellipsizeMode="tail" numberOfLines={1} style={styles.memberChipLabel}>
                    {member.name}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => handleRemoveMember(member.id, member.name)}
                  style={styles.memberChipRemove}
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
