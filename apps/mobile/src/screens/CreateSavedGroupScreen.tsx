import type { StackScreenProps } from '@react-navigation/stack';
import { useState } from 'react';

import { DraftPeopleEditor } from '../components/DraftPeopleEditor';
import { NameField } from '../components/NameField';
import { PrimaryButton } from '../components/PrimaryButton';
import { ScreenScaffold } from '../components/ScreenScaffold';
import { SectionHeader } from '../components/SectionHeader';
import { showDialog } from '../lib/dialog';
import {
  createSavedGroup,
  createSavedGroupMember,
  savedGroupNameExists,
} from '../lib/repository';
import type { RootStackParamList } from '../navigation/types';
import { useSplitmate } from '../state/SplitmateProvider';
import type { Person } from '../types';

type CreateSavedGroupScreenProps = StackScreenProps<RootStackParamList, 'CreateSavedGroup'>;

export function CreateSavedGroupScreen({ navigation }: CreateSavedGroupScreenProps) {
  const [name, setName] = useState('');
  const [members, setMembers] = useState<Person[]>([]);
  const { refreshSavedGroups, copy } = useSplitmate();

  function handleCreate() {
    const trimmedName = name.trim();

    if (!trimmedName) {
      showDialog(copy.alertSavedGroupNameNeededTitle, copy.alertSavedGroupNameNeededBody);
      return;
    }

    if (savedGroupNameExists(trimmedName)) {
      showDialog(copy.alertDuplicateSavedGroupNameTitle, copy.alertDuplicateSavedGroupNameBody);
      return;
    }

    const group = createSavedGroup(trimmedName);
    for (const member of members) {
      createSavedGroupMember(group.id, member.name, member.avatar);
    }
    refreshSavedGroups();
    navigation.replace('SavedGroupDetail', {
      savedGroupId: group.id,
      savedGroupName: group.name,
    });
  }

  return (
    <ScreenScaffold
      footer={<PrimaryButton label={copy.createSavedGroup} onPress={handleCreate} />}
      footerFollowsKeyboard
    >
      <NameField
        autoFocus
        onChangeText={setName}
        placeholder={copy.savedGroupNamePlaceholder}
        value={name}
      />
      <SectionHeader title={`${members.length} ${copy.membersUnit(members.length)}`} />
      <DraftPeopleEditor onChange={setMembers} people={members} />
    </ScreenScaffold>
  );
}
