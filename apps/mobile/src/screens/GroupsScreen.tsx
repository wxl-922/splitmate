import { useFocusEffect } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';
import { useCallback } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { ScreenScaffold } from '../components/ScreenScaffold';
import { SectionCard } from '../components/SectionCard';
import { formatCents } from '../lib/money';
import type { RootStackParamList } from '../navigation/types';
import { useSplitmate } from '../state/SplitmateProvider';
import { styles } from './GroupsScreen.styles';

type GroupsScreenProps = StackScreenProps<RootStackParamList, 'Groups'>;

export function GroupsScreen({ navigation }: GroupsScreenProps) {
  const { groups, newGroupName, setNewGroupName, createGroupFromInput, copy } = useSplitmate();

  useFocusEffect(
    useCallback(() => {
      setNewGroupName('');
    }, [setNewGroupName])
  );

  function handleCreateGroup() {
    const group = createGroupFromInput();

    if (group) {
      navigation.navigate('GroupDetail', { groupId: group.id });
    }
  }

  return (
    <ScreenScaffold>
      <SectionCard title={copy.createGroup}>
        <TextInput
          onChangeText={setNewGroupName}
          placeholder={copy.groupNamePlaceholder}
          placeholderTextColor="#8a8a8a"
          style={styles.textInput}
          value={newGroupName}
        />
        <Pressable onPress={handleCreateGroup} style={styles.primaryButton}>
          <Text style={styles.primaryButtonLabel}>{copy.createGroupAction}</Text>
        </Pressable>
      </SectionCard>

      <SectionCard title={copy.yourGroups}>
        <View style={styles.groupList}>
          {groups.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateTitle}>{copy.nothingYet}</Text>
              {/* Future helper copy: Your first group will unlock members, bills, and settlement suggestions. */}
            </View>
          ) : (
            groups.map((group) => (
              <Pressable
                key={group.id}
                onPress={() => navigation.navigate('GroupDetail', { groupId: group.id })}
                style={styles.groupCard}
              >
                <View style={styles.groupCardTop}>
                  <Text style={styles.groupCardTitle}>{group.name}</Text>
                  <Text style={styles.groupCardAmount}>{formatCents(group.totalCents)}</Text>
                </View>
                <Text style={styles.groupCardMeta}>
                  {copy.groupCardMeta(group.memberCount, group.billCount)}
                </Text>
              </Pressable>
            ))
          )}
        </View>
      </SectionCard>
    </ScreenScaffold>
  );
}
