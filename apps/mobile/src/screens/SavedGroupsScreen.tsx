import { useFocusEffect } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';
import { useCallback, useLayoutEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { AvatarStack } from '../components/AvatarStack';
import { EmptyState } from '../components/EmptyState';
import { HeaderIconButton } from '../components/HeaderIconButton';
import { ScreenScaffold } from '../components/ScreenScaffold';
import { SearchField } from '../components/SearchField';
import type { RootStackParamList } from '../navigation/types';
import { useSplitmate } from '../state/SplitmateProvider';
import { useColors } from '../state/ThemeProvider';
import { useStyles } from './SavedGroupsScreen.styles';

type SavedGroupsScreenProps = StackScreenProps<RootStackParamList, 'SavedGroups'>;

export function SavedGroupsScreen({ navigation }: SavedGroupsScreenProps) {
  const colors = useColors();
  const styles = useStyles();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { savedGroups, refreshSavedGroups, copy } = useSplitmate();

  useFocusEffect(
    useCallback(() => {
      refreshSavedGroups();
    }, [])
  );

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <HeaderIconButton
          icon={isSearchOpen ? 'close' : 'search'}
          label={isSearchOpen ? copy.cancel : copy.searchSavedGroupsPlaceholder}
          onPress={() => {
            setSearchQuery('');
            setIsSearchOpen(!isSearchOpen);
          }}
        />
      ),
    });
  }, [copy, isSearchOpen, navigation]);

  const normalizedQuery = searchQuery.trim().toLocaleLowerCase();
  const filteredGroups = savedGroups.filter((group) =>
    group.name.toLocaleLowerCase().includes(normalizedQuery)
  );

  return (
    <ScreenScaffold>
      {isSearchOpen ? (
        <SearchField
          autoFocus
          onChangeText={setSearchQuery}
          placeholder={copy.searchSavedGroupsPlaceholder}
          value={searchQuery}
        />
      ) : null}

      {savedGroups.length === 0 ? (
        <EmptyState
          action={{
            label: copy.createSavedGroup,
            onPress: () => navigation.navigate('CreateSavedGroup'),
          }}
          icon="people-outline"
          title={copy.nothingYet}
        />
      ) : filteredGroups.length === 0 ? (
        <EmptyState icon="search" title={copy.noMatchingSavedGroups} />
      ) : (
        <View style={styles.list}>
          {filteredGroups.map((group) => (
            <Pressable
              accessibilityRole="button"
              key={group.id}
              onPress={() =>
                navigation.navigate('SavedGroupDetail', {
                  savedGroupId: group.id,
                  savedGroupName: group.name,
                })
              }
              style={({ pressed }) => [styles.card, pressed ? styles.cardPressed : null]}
            >
              <View style={styles.row}>
                <Text numberOfLines={1} style={styles.name}>
                  {group.name}
                </Text>
                <Text style={styles.count}>
                  {group.members.length} {copy.membersUnit(group.members.length)}
                </Text>
              </View>
              {group.members.length > 0 ? (
                <AvatarStack
                  background={colors.surface}
                  maxVisible={7}
                  people={group.members}
                  size={40}
                />
              ) : null}
            </Pressable>
          ))}
        </View>
      )}
    </ScreenScaffold>
  );
}
