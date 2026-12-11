import { useFocusEffect } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';
import { useCallback, useState } from 'react';

import { GroupSettingsForm } from '../components/GroupSettingsForm';
import { ScreenScaffold } from '../components/ScreenScaffold';
import { showDialog } from '../lib/dialog';
import {
  deleteSavedGroup,
  getSavedGroupDetail,
  savedGroupNameExists,
  updateSavedGroup,
} from '../lib/repository';
import type { RootStackParamList } from '../navigation/types';
import { useSplitmate } from '../state/SplitmateProvider';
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

  useFocusEffect(
    useCallback(() => {
      setDetail(getSavedGroupDetail(savedGroupId));
    }, [savedGroupId])
  );

  function handleRename(name: string) {
    const trimmedName = name.trim();

    if (!trimmedName) {
      showDialog(copy.alertSavedGroupNameNeededTitle, copy.alertSavedGroupNameNeededBody);
      return;
    }

    if (savedGroupNameExists(trimmedName, savedGroupId)) {
      showDialog(copy.alertDuplicateSavedGroupNameTitle, copy.alertDuplicateSavedGroupNameBody);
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

    showDialog(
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
    <GroupSettingsForm
      deleteLabel={copy.deleteSavedGroup}
      name={detail.group.name}
      namePlaceholder={copy.savedGroupNamePlaceholder}
      onDelete={handleDeleteGroup}
      onRename={handleRename}
      saveLabel={copy.saveSavedGroupName}
    />
  );
}
