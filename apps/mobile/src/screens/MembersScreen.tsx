import { useFocusEffect } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';
import { useCallback } from 'react';

import { PeopleEditor } from '../components/PeopleEditor';
import { ScreenScaffold } from '../components/ScreenScaffold';
import { SectionHeader } from '../components/SectionHeader';
import type { RootStackParamList } from '../navigation/types';
import { useSplitmate } from '../state/SplitmateProvider';

type MembersScreenProps = StackScreenProps<RootStackParamList, 'Members'>;

export function MembersScreen({ route }: MembersScreenProps) {
  const { groupDetail, loadGroup, saveMember, deleteMember, isMemberReferenced, copy } =
    useSplitmate();
  const { groupId } = route.params;

  useFocusEffect(
    useCallback(() => {
      loadGroup(groupId);
    }, [groupId])
  );

  if (!groupDetail || groupDetail.group.id !== groupId) {
    return <ScreenScaffold />;
  }

  const { members } = groupDetail;

  return (
    <ScreenScaffold>
      <SectionHeader title={`${members.length} ${copy.membersUnit(members.length)}`} />
      <PeopleEditor
        getRemovalBlocker={(member) =>
          isMemberReferenced(member.id)
            ? copy.alertMemberCannotBeRemovedBody(member.name)
            : undefined
        }
        onRemove={(memberId) => deleteMember(memberId, groupId)}
        onSave={(input) => saveMember(groupId, input)}
        people={members}
      />
    </ScreenScaffold>
  );
}
