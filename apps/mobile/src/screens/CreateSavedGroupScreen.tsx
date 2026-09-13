import type { StackScreenProps } from '@react-navigation/stack';
import { useCallback, useLayoutEffect, useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';

import { DraftMembersEditor } from '../components/DraftMembersEditor';
import type { DraftMember } from '../components/DraftMembersEditor';
import { ScreenScaffold } from '../components/ScreenScaffold';
import {
  createSavedGroup,
  createSavedGroupMember,
  savedGroupNameExists,
} from '../lib/repository';
import type { RootStackParamList } from '../navigation/types';
import { useSplitmate } from '../state/SplitmateProvider';
import { sharedStyles as styles } from '../styles/sharedStyles';

type CreateSavedGroupScreenProps = StackScreenProps<RootStackParamList, 'CreateSavedGroup'>;

export function CreateSavedGroupScreen({ navigation }: CreateSavedGroupScreenProps) {
  const [name, setName] = useState('');
  const [members, setMembers] = useState<DraftMember[]>([]);
  const { refreshSavedGroups, copy } = useSplitmate();

  const handleCreate = useCallback(() => {
    const trimmedName = name.trim();

    if (!trimmedName) {
      Alert.alert(copy.alertSavedGroupNameNeededTitle, copy.alertSavedGroupNameNeededBody);
      return;
    }

    if (savedGroupNameExists(trimmedName)) {
      Alert.alert(copy.alertDuplicateSavedGroupNameTitle, copy.alertDuplicateSavedGroupNameBody);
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
  }, [copy, members, name, navigation, refreshSavedGroups]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable onPress={handleCreate} style={styles.headerDoneButton}>
          <Text style={styles.headerDoneButtonLabel}>{copy.done}</Text>
        </Pressable>
      ),
    });
  }, [copy.done, handleCreate, navigation]);

  return (
    <ScreenScaffold>
      <View style={styles.formSection}>
        <View style={styles.creationSectionHeader}>
          <View style={styles.creationStepBadge}>
            <Text style={styles.creationStepBadgeLabel}>1</Text>
          </View>
          <Text style={styles.formSectionTitle}>{copy.nameStepTitle}</Text>
        </View>
        <Text style={styles.creationFieldLabel}>{copy.savedGroupNamePlaceholder}</Text>
        <TextInput
          autoFocus
          onChangeText={setName}
          placeholder={copy.savedGroupNamePlaceholder}
          placeholderTextColor="#8a8a8a"
          style={styles.textInput}
          value={name}
        />
      </View>

      <View style={styles.formSection}>
        <View style={styles.creationSectionHeader}>
          <View style={styles.creationStepBadge}>
            <Text style={styles.creationStepBadgeLabel}>2</Text>
          </View>
          <Text style={styles.formSectionTitle}>{copy.membersStepTitle}</Text>
        </View>
        <DraftMembersEditor copy={copy} members={members} onChange={setMembers} />
      </View>
    </ScreenScaffold>
  );
}
