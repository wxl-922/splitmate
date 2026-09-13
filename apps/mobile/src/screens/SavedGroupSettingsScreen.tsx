import { useFocusEffect } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';
import { useCallback, useState } from 'react';
import { Alert, Pressable, Text, TextInput } from 'react-native';

import { ScreenScaffold } from '../components/ScreenScaffold';
import { SectionCard } from '../components/SectionCard';
import {
  deleteSavedGroup,
  getSavedGroupDetail,
  savedGroupNameExists,
  updateSavedGroup,
} from '../lib/repository';
import type { RootStackParamList } from '../navigation/types';
import { useSplitmate } from '../state/SplitmateProvider';
import { sharedStyles as styles } from '../styles/sharedStyles';
import type { SavedGroupDetail } from '../types';

type SavedGroupSettingsScreenProps = StackScreenProps<
  RootStackParamList,
  'SavedGroupSettings'
>;

export function SavedGroupSettingsScreen({
  navigation,
  route,
}: SavedGroupSettingsScreenProps) {
  const { savedGroupId } = route.params;
  const { refreshSavedGroups, copy } = useSplitmate();
  const [detail, setDetail] = useState<SavedGroupDetail | null>(null);
  const [groupName, setGroupName] = useState(route.params.savedGroupName);

  useFocusEffect(
    useCallback(() => {
      const nextDetail = getSavedGroupDetail(savedGroupId);
      setDetail(nextDetail);
      setGroupName(nextDetail?.group.name ?? '');
    }, [savedGroupId])
  );

  function handleSaveGroupName() {
    const trimmedName = groupName.trim();

    if (!trimmedName) {
      Alert.alert(copy.alertSavedGroupNameNeededTitle, copy.alertSavedGroupNameNeededBody);
      return;
    }

    if (savedGroupNameExists(trimmedName, savedGroupId)) {
      Alert.alert(copy.alertDuplicateSavedGroupNameTitle, copy.alertDuplicateSavedGroupNameBody);
      return;
    }

    updateSavedGroup(savedGroupId, trimmedName);
    setDetail(getSavedGroupDetail(savedGroupId));
    navigation.setParams({ savedGroupName: trimmedName });
    refreshSavedGroups();
  }

  function handleDeleteGroup() {
    if (!detail) {
      return;
    }

    Alert.alert(
      copy.alertDeleteSavedGroupTitle,
      copy.alertDeleteSavedGroupBody(detail.group.name),
      [
        { text: copy.actionCancel, style: 'cancel' },
        {
          text: copy.actionDelete,
          style: 'destructive',
          onPress: () => {
            deleteSavedGroup(savedGroupId);
            refreshSavedGroups();
            navigation.popTo('SavedGroups');
          },
        },
      ]
    );
  }

  if (!detail) {
    return <ScreenScaffold />;
  }

  return (
    <ScreenScaffold>
      <SectionCard title={copy.nameField}>
        <TextInput
          onChangeText={setGroupName}
          placeholder={copy.savedGroupNamePlaceholder}
          placeholderTextColor="#8a8a8a"
          style={styles.textInput}
          value={groupName}
        />
        <Pressable onPress={handleSaveGroupName} style={styles.primaryButton}>
          <Text style={styles.primaryButtonLabel}>{copy.saveSavedGroupName}</Text>
        </Pressable>
      </SectionCard>

      <SectionCard title={copy.deleteSavedGroup}>
        <Pressable onPress={handleDeleteGroup} style={styles.dangerButton}>
          <Text style={styles.dangerButtonLabel}>{copy.deleteSavedGroup}</Text>
        </Pressable>
      </SectionCard>
    </ScreenScaffold>
  );
}
