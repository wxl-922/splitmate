import { useFocusEffect } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';
import { useCallback, useLayoutEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { EmptyState } from '../components/EmptyState';
import { HeaderIconButton } from '../components/HeaderIconButton';
import { ScreenScaffold } from '../components/ScreenScaffold';
import { SearchField } from '../components/SearchField';
import { formatCents } from '../lib/money';
import type { RootStackParamList } from '../navigation/types';
import { useSplitmate } from '../state/SplitmateProvider';
import type { GroupSummary } from '../types';
import { useStyles } from './GroupsScreen.styles';

type GroupsScreenProps = StackScreenProps<RootStackParamList, 'Groups'>;

export function GroupsScreen({ navigation }: GroupsScreenProps) {
  const styles = useStyles();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { groups, refreshGroups, copy } = useSplitmate();

  useFocusEffect(
    useCallback(() => {
      refreshGroups();
    }, [])
  );

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <HeaderIconButton
          icon={isSearchOpen ? 'close' : 'search'}
          label={isSearchOpen ? copy.cancel : copy.searchBillGroupsPlaceholder}
          onPress={() => {
            setSearchQuery('');
            setIsSearchOpen(!isSearchOpen);
          }}
        />
      ),
    });
  }, [copy, isSearchOpen, navigation]);

  const filteredGroups = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLocaleLowerCase();

    if (!normalizedQuery) {
      return groups;
    }

    return groups.filter((group) => group.name.toLocaleLowerCase().includes(normalizedQuery));
  }, [groups, searchQuery]);

  function renderStatus(group: GroupSummary) {
    if (group.pendingTransferCount > 0) {
      return (
        <View style={styles.statusPill}>
          <Text numberOfLines={1} style={styles.statusPillLabel}>
            {copy.unpaidCount(group.pendingTransferCount)}
          </Text>
        </View>
      );
    }

    return group.billCount > 0 ? (
      <Text numberOfLines={1} style={styles.statusLabel}>
        {copy.allSettled}
      </Text>
    ) : null;
  }

  return (
    <ScreenScaffold>
      {isSearchOpen ? (
        <SearchField
          autoFocus
          onChangeText={setSearchQuery}
          placeholder={copy.searchBillGroupsPlaceholder}
          value={searchQuery}
        />
      ) : null}

      {groups.length === 0 ? (
        <EmptyState
          action={{
            label: copy.createGroup,
            onPress: () => navigation.navigate('CreateBillGroup'),
          }}
          icon="receipt-outline"
          title={copy.nothingYet}
        />
      ) : filteredGroups.length === 0 ? (
        <EmptyState icon="search" title={copy.noMatchingBillGroups} />
      ) : (
        <View style={styles.list}>
          {filteredGroups.map((group) => (
            <Pressable
              accessibilityRole="button"
              key={group.id}
              onPress={() => navigation.navigate('GroupDetail', { groupId: group.id })}
              style={({ pressed }) => [styles.card, pressed ? styles.cardPressed : null]}
            >
              <View style={styles.row}>
                <Text numberOfLines={1} style={styles.name}>
                  {group.name}
                </Text>
                <Text style={styles.amount}>{formatCents(group.totalCents)}</Text>
              </View>
              <View style={styles.row}>
                <View style={styles.stat}>
                  <Text style={styles.statValue}>{group.memberCount}</Text>
                  <Text style={styles.statUnit}>{copy.membersUnit(group.memberCount)}</Text>
                </View>
                <View style={styles.stat}>
                  <Text style={styles.statValue}>{group.billCount}</Text>
                  <Text style={styles.statUnit}>{copy.billsUnit(group.billCount)}</Text>
                </View>
                <View style={styles.status}>{renderStatus(group)}</View>
              </View>
            </Pressable>
          ))}
        </View>
      )}
    </ScreenScaffold>
  );
}
