import { useFocusEffect } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';
import { useCallback, useLayoutEffect, useState } from 'react';

import { HeaderIconButton } from '../components/HeaderIconButton';
import type { PersonInput } from '../components/MemberSheet';
import { PeopleEditor } from '../components/PeopleEditor';
import { ScreenScaffold } from '../components/ScreenScaffold';
import { SectionHeader } from '../components/SectionHeader';
import {
  createSavedGroupMember,
  getSavedGroupDetail,
  removeSavedGroupMember,
  savedGroupMemberNameExists,
  updateSavedGroupMember,
} from '../lib/repository';
import type { RootStackParamList } from '../navigation/types';
import { useSplitmate } from '../state/SplitmateProvider';
import type { SavedGroupDetail } from '../types';

type SavedGroupDetailScreenProps = StackScreenProps<RootStackParamList, 'SavedGroupDetail'>;

export function SavedGroupDetailScreen({ navigation, route }: SavedGroupDetailScreenProps) {
  const { savedGroupId } = route.params;
  const { refreshSavedGroups, copy } = useSplitmate();
  const [detail, setDetail] = useState<SavedGroupDetail | null>(null);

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
        <HeaderIconButton
          icon="ellipsis-horizontal"
          label={copy.savedGroupSettings}
          onPress={() =>
            navigation.navigate('SavedGroupSettings', {
              savedGroupId,
              savedGroupName: detail?.group.name ?? route.params.savedGroupName,
            })
          }
        />
      ),
    });
  }, [
    copy.savedGroupSettings,
    detail?.group.name,
    navigation,
    route.params.savedGroupName,
    savedGroupId,
  ]);

  function handleSaveMember({ id, name, avatar }: PersonInput) {
    if (!name) {
      return copy.alertMemberNameNeededBody;
    }

    if (savedGroupMemberNameExists(savedGroupId, name, id)) {
      return copy.alertDuplicateSavedGroupMemberBody;
    }

    if (id) {
      updateSavedGroupMember(id, savedGroupId, name, avatar);
    } else {
      createSavedGroupMember(savedGroupId, name, avatar);
    }

    refresh();
    return null;
  }

  function handleRemoveMember(memberId: string) {
    removeSavedGroupMember(memberId, savedGroupId);
    refresh();
  }

  if (!detail) {
    return <ScreenScaffold />;
  }

  const { members } = detail;

  return (
    <ScreenScaffold>
      <SectionHeader title={`${members.length} ${copy.membersUnit(members.length)}`} />
      <PeopleEditor onRemove={handleRemoveMember} onSave={handleSaveMember} people={members} />
    </ScreenScaffold>
  );
}
