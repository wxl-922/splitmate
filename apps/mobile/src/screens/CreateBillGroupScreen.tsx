import type { StackScreenProps } from '@react-navigation/stack';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { AvatarStack } from '../components/AvatarStack';
import { DraftPeopleEditor } from '../components/DraftPeopleEditor';
import { NameField } from '../components/NameField';
import { PrimaryButton } from '../components/PrimaryButton';
import { ScreenScaffold } from '../components/ScreenScaffold';
import { SectionHeader } from '../components/SectionHeader';
import type { RootStackParamList } from '../navigation/types';
import { useSplitmate } from '../state/SplitmateProvider';
import { useColors } from '../state/ThemeProvider';
import type { Person, SavedGroupSummary } from '../types';
import { useStyles } from './CreateBillGroupScreen.styles';

type CreateBillGroupScreenProps = StackScreenProps<RootStackParamList, 'CreateBillGroup'>;

function normalizeName(person: Person) {
  return person.name.trim().toLocaleLowerCase();
}

export function CreateBillGroupScreen({ navigation }: CreateBillGroupScreenProps) {
  const colors = useColors();
  const styles = useStyles();
  const [name, setName] = useState('');
  const [members, setMembers] = useState<Person[]>([]);
  const { savedGroups, createGroupWithMembers, copy } = useSplitmate();
  const savedGroupsWithMembers = savedGroups.filter((group) => group.members.length > 0);
  const memberNames = new Set(members.map(normalizeName));

  function isGroupAdded(group: SavedGroupSummary) {
    return group.members.every((member) => memberNames.has(normalizeName(member)));
  }

  function handleToggleGroup(group: SavedGroupSummary) {
    if (isGroupAdded(group)) {
      const namesToRemove = new Set(group.members.map(normalizeName));
      setMembers(members.filter((member) => !namesToRemove.has(normalizeName(member))));
      return;
    }

    const newMembers = group.members
      .filter((member) => !memberNames.has(normalizeName(member)))
      .map(({ id, name: memberName, avatar }) => ({ id, name: memberName, avatar }));
    setMembers([...members, ...newMembers]);
  }

  function handleCreate() {
    const groupId = createGroupWithMembers(name, members);

    if (groupId) {
      navigation.replace('GroupDetail', { groupId });
    }
  }

  return (
    <ScreenScaffold
      footer={<PrimaryButton label={copy.createGroup} onPress={handleCreate} />}
      footerFollowsKeyboard
    >
      <NameField
        autoFocus
        onChangeText={setName}
        placeholder={copy.groupNamePlaceholder}
        value={name}
      />

      {savedGroupsWithMembers.length > 0 ? (
        <View style={styles.section}>
          <SectionHeader title={copy.addFromGroup} />
          <ScrollView
            contentContainerStyle={styles.groupList}
            horizontal
            keyboardShouldPersistTaps="handled"
            showsHorizontalScrollIndicator={false}
            style={styles.groupScroller}
          >
            {savedGroupsWithMembers.map((group) => {
              const isAdded = isGroupAdded(group);

              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: isAdded }}
                  key={group.id}
                  onPress={() => handleToggleGroup(group)}
                  style={[styles.group, isAdded ? styles.groupSelected : null]}
                >
                  <Text numberOfLines={1} style={styles.groupName}>
                    {group.name}
                  </Text>
                  <AvatarStack
                    background={isAdded ? colors.surface : colors.background}
                    maxVisible={4}
                    people={group.members}
                    size={28}
                  />
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      <SectionHeader title={`${members.length} ${copy.membersUnit(members.length)}`} />
      <DraftPeopleEditor onChange={setMembers} people={members} />
    </ScreenScaffold>
  );
}
