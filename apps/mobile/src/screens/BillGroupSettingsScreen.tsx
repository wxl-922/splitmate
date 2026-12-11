import { useFocusEffect } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';
import { useCallback } from 'react';

import { GroupSettingsForm } from '../components/GroupSettingsForm';
import { ScreenScaffold } from '../components/ScreenScaffold';
import { SettingsList, SettingsRow } from '../components/SettingsList';
import type { RootStackParamList } from '../navigation/types';
import { useSplitmate } from '../state/SplitmateProvider';

type BillGroupSettingsScreenProps = StackScreenProps<RootStackParamList, 'BillGroupSettings'>;

export function BillGroupSettingsScreen({ navigation, route }: BillGroupSettingsScreenProps) {
  const { groupDetail, loadGroup, renameGroup, confirmDeleteGroup, copy } = useSplitmate();
  const { groupId } = route.params;

  useFocusEffect(
    useCallback(() => {
      loadGroup(groupId);
    }, [groupId])
  );

  if (!groupDetail || groupDetail.group.id !== groupId) {
    return <ScreenScaffold />;
  }

  const { group, members, bills, recordedTransfers } = groupDetail;

  return (
    <GroupSettingsForm
      deleteLabel={copy.deleteGroup}
      name={group.name}
      namePlaceholder={copy.groupNamePlaceholder}
      onDelete={() =>
        confirmDeleteGroup(groupId, group.name, () => navigation.popTo('Groups'))
      }
      onRename={(name) => renameGroup(groupId, name)}
      saveLabel={copy.saveGroupName}
    >
      <SettingsList>
        <SettingsRow
          icon="people-outline"
          label={copy.members}
          onPress={() => navigation.navigate('Members', { groupId })}
          value={String(members.length)}
        />
        <SettingsRow
          icon="receipt-outline"
          label={copy.bills}
          onPress={() => navigation.navigate('Bills', { groupId })}
          value={String(bills.length)}
        />
        <SettingsRow
          icon="swap-horizontal-outline"
          label={copy.transferHistory}
          onPress={() => navigation.navigate('Transfers', { groupId })}
          value={String(recordedTransfers.length)}
        />
      </SettingsList>
    </GroupSettingsForm>
  );
}
