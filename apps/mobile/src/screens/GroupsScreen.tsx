import { useFocusEffect } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { ScreenScaffold } from '../components/ScreenScaffold';
import { formatCents } from '../lib/money';
import type { RootStackParamList } from '../navigation/types';
import { useSplitmate } from '../state/SplitmateProvider';
import { styles } from './GroupsScreen.styles';

type GroupsScreenProps = StackScreenProps<RootStackParamList, 'Groups'>;

export function GroupsScreen({ navigation }: GroupsScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const { groups, refreshGroups, copy } = useSplitmate();

  useFocusEffect(
    useCallback(() => {
      refreshGroups();
    }, [])
  );

  const filteredGroups = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLocaleLowerCase();

    if (!normalizedQuery) {
      return groups;
    }

    return groups.filter((group) => group.name.toLocaleLowerCase().includes(normalizedQuery));
  }, [groups, searchQuery]);

  return (
    <ScreenScaffold>
      <TextInput
        onChangeText={setSearchQuery}
        placeholder={copy.searchBillGroupsPlaceholder}
        placeholderTextColor="#8a8a8a"
        style={styles.textInput}
        value={searchQuery}
      />

      <View style={styles.flatList}>
        {groups.length === 0 ? (
          <View style={styles.flatEmptyState}>
            <Text style={styles.flatEmptyStateTitle}>{copy.nothingYet}</Text>
            {/* Future helper copy: Your first group will unlock members, bills, and settlement suggestions. */}
          </View>
        ) : filteredGroups.length === 0 ? (
          <View style={styles.flatEmptyState}>
            <Text style={styles.flatEmptyStateTitle}>{copy.noMatchingBillGroups}</Text>
          </View>
        ) : (
          filteredGroups.map((group) => (
            <Pressable
              key={group.id}
              onPress={() => navigation.navigate('GroupDetail', { groupId: group.id })}
              style={styles.flatListRow}
            >
              <View style={styles.flatListRowTop}>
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
    </ScreenScaffold>
  );
}
