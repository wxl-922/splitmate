import { useFocusEffect } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';
import { useCallback, useEffect } from 'react';
import { Pressable, Text, TextInput } from 'react-native';

import { ScreenScaffold } from '../components/ScreenScaffold';
import { SectionCard } from '../components/SectionCard';
import type { RootStackParamList } from '../navigation/types';
import { useSplitmate } from '../state/SplitmateProvider';
import { sharedStyles as styles } from '../styles/sharedStyles';

type BillGroupSettingsScreenProps = StackScreenProps<RootStackParamList, 'BillGroupSettings'>;

export function BillGroupSettingsScreen({ navigation, route }: BillGroupSettingsScreenProps) {
  const {
    groupDetail,
    groupNameInput,
    setGroupNameInput,
    loadGroup,
    handleUpdateGroupName,
    confirmDeleteGroup,
    copy,
  } = useSplitmate();
  const { groupId } = route.params;

  useFocusEffect(
    useCallback(() => {
      loadGroup(groupId);
    }, [groupId])
  );

  useEffect(() => {
    setGroupNameInput(groupDetail?.group.id === groupId ? groupDetail.group.name : '');
  }, [groupDetail?.group.id, groupDetail?.group.name, groupId]);

  if (!groupDetail || groupDetail.group.id !== groupId) {
    return <ScreenScaffold />;
  }

  return (
    <ScreenScaffold>
      <SectionCard title={copy.nameField}>
        <TextInput
          onChangeText={setGroupNameInput}
          placeholder={copy.groupNamePlaceholder}
          placeholderTextColor="#8a8a8a"
          style={styles.textInput}
          value={groupNameInput}
        />
        <Pressable
          onPress={() => handleUpdateGroupName(groupDetail.group.id)}
          style={styles.primaryButton}
        >
          <Text style={styles.primaryButtonLabel}>{copy.saveGroupName}</Text>
        </Pressable>
      </SectionCard>

      <SectionCard title={copy.deleteGroup}>
        <Pressable
          onPress={() =>
            confirmDeleteGroup(groupDetail.group.id, groupDetail.group.name, () =>
              navigation.popTo('Groups')
            )
          }
          style={styles.dangerButton}
        >
          <Text style={styles.dangerButtonLabel}>{copy.deleteGroup}</Text>
        </Pressable>
      </SectionCard>
    </ScreenScaffold>
  );
}
