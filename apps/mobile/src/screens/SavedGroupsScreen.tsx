import { useFocusEffect } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { ScreenScaffold } from '../components/ScreenScaffold';
import type { RootStackParamList } from '../navigation/types';
import { useSplitmate } from '../state/SplitmateProvider';
import { sharedStyles as styles } from '../styles/sharedStyles';

type SavedGroupsScreenProps = StackScreenProps<RootStackParamList, 'SavedGroups'>;

export function SavedGroupsScreen({ navigation }: SavedGroupsScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const { savedGroups, refreshSavedGroups, copy } = useSplitmate();

  useFocusEffect(
    useCallback(() => {
      refreshSavedGroups();
    }, [])
  );

  const filteredGroups = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLocaleLowerCase();

    if (!normalizedQuery) {
      return savedGroups;
    }

    return savedGroups.filter((group) =>
      group.name.toLocaleLowerCase().includes(normalizedQuery)
    );
  }, [savedGroups, searchQuery]);

  return (
    <ScreenScaffold>
      <TextInput
        onChangeText={setSearchQuery}
        placeholder={copy.searchSavedGroupsPlaceholder}
        placeholderTextColor="#8a8a8a"
        style={styles.textInput}
        value={searchQuery}
      />

      <View style={styles.flatList}>
        {savedGroups.length === 0 ? (
          <View style={styles.flatEmptyState}>
            <Text style={styles.flatEmptyStateTitle}>{copy.nothingYet}</Text>
          </View>
        ) : filteredGroups.length === 0 ? (
          <View style={styles.flatEmptyState}>
            <Text style={styles.flatEmptyStateTitle}>{copy.noMatchingSavedGroups}</Text>
          </View>
        ) : (
          filteredGroups.map((group) => (
            <Pressable
              key={group.id}
              onPress={() =>
                navigation.navigate('SavedGroupDetail', {
                  savedGroupId: group.id,
                  savedGroupName: group.name,
                })
              }
              style={styles.flatListRow}
            >
              <Text style={styles.groupCardTitle}>{group.name}</Text>
              <Text style={styles.groupCardMeta}>
                {copy.savedGroupCardMeta(group.memberCount)}
              </Text>
            </Pressable>
          ))
        )}
      </View>
    </ScreenScaffold>
  );
}
