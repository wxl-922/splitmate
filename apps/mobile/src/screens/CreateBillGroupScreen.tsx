import Ionicons from '@expo/vector-icons/Ionicons';
import type { StackScreenProps } from '@react-navigation/stack';
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';

import { DraftMembersEditor } from '../components/DraftMembersEditor';
import type { DraftMember } from '../components/DraftMembersEditor';
import { ScreenScaffold } from '../components/ScreenScaffold';
import { createMember } from '../lib/repository';
import type { RootStackParamList } from '../navigation/types';
import { useSplitmate } from '../state/SplitmateProvider';
import { sharedStyles as styles } from '../styles/sharedStyles';

type CreateBillGroupScreenProps = StackScreenProps<RootStackParamList, 'CreateBillGroup'>;

type MemberSource =
  | { kind: 'manual' }
  | { kind: 'saved'; savedGroupId: string };

export function CreateBillGroupScreen({ navigation }: CreateBillGroupScreenProps) {
  const [memberSource, setMemberSource] = useState<MemberSource | null>(null);
  const [isSourceOpen, setIsSourceOpen] = useState(false);
  const [sourceSearchQuery, setSourceSearchQuery] = useState('');
  const [manualMembers, setManualMembers] = useState<DraftMember[]>([]);
  const {
    savedGroups,
    newGroupName,
    setNewGroupName,
    createGroupFromInput,
    refreshGroups,
    copy,
  } = useSplitmate();

  useEffect(() => {
    return () => setNewGroupName('');
  }, []);

  const selectedSavedGroup =
    memberSource?.kind === 'saved'
      ? savedGroups.find((group) => group.id === memberSource.savedGroupId)
      : undefined;
  const filteredSavedGroups = useMemo(() => {
    const normalizedQuery = sourceSearchQuery.trim().toLocaleLowerCase();

    if (!normalizedQuery) {
      return savedGroups;
    }

    return savedGroups.filter((group) =>
      group.name.toLocaleLowerCase().includes(normalizedQuery)
    );
  }, [savedGroups, sourceSearchQuery]);

  function selectMemberSource(source: MemberSource) {
    setMemberSource(source);
    setIsSourceOpen(false);
    setSourceSearchQuery('');
  }

  const handleCreateGroup = useCallback(() => {
    if (!newGroupName.trim()) {
      Alert.alert(copy.alertGroupNameNeededTitle, copy.alertGroupNameCreateBody);
      return;
    }

    if (!memberSource) {
      Alert.alert(copy.alertMemberSourceNeededTitle, copy.alertMemberSourceNeededBody);
      return;
    }

    const group = createGroupFromInput(
      memberSource.kind === 'saved' ? memberSource.savedGroupId : undefined
    );

    if (group) {
      if (memberSource.kind === 'manual') {
        for (const member of manualMembers) {
          createMember(group.id, member.name, member.avatar);
        }
        refreshGroups();
      }

      navigation.replace('GroupDetail', { groupId: group.id });
    }
  }, [
    copy,
    createGroupFromInput,
    manualMembers,
    memberSource,
    navigation,
    newGroupName,
    refreshGroups,
  ]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable onPress={handleCreateGroup} style={styles.headerDoneButton}>
          <Text style={styles.headerDoneButtonLabel}>{copy.done}</Text>
        </Pressable>
      ),
    });
  }, [copy.done, handleCreateGroup, navigation]);

  return (
    <ScreenScaffold>
      <View style={styles.formSection}>
        <View style={styles.creationSectionHeader}>
          <View style={styles.creationStepBadge}>
            <Text style={styles.creationStepBadgeLabel}>1</Text>
          </View>
          <Text style={styles.formSectionTitle}>{copy.nameStepTitle}</Text>
        </View>
        <Text style={styles.creationFieldLabel}>{copy.groupNamePlaceholder}</Text>
        <TextInput
          autoFocus
          onChangeText={setNewGroupName}
          placeholder={copy.groupNamePlaceholder}
          placeholderTextColor="#8a8a8a"
          style={styles.textInput}
          value={newGroupName}
        />
      </View>

      <View style={styles.formSection}>
        <View style={styles.creationSectionHeader}>
          <View style={styles.creationStepBadge}>
            <Text style={styles.creationStepBadgeLabel}>2</Text>
          </View>
          <Text style={styles.formSectionTitle}>{copy.membersStepTitle}</Text>
        </View>

        <Text style={styles.creationFieldLabel}>{copy.memberSourceLabel}</Text>
        <Pressable
          onPress={() => setIsSourceOpen((current) => !current)}
          style={[
            styles.sourceSelectButton,
            isSourceOpen ? styles.sourceSelectButtonOpen : null,
          ]}
        >
          <View style={styles.sourceOptionIcon}>
            <Ionicons
              color="#333333"
              name={memberSource?.kind === 'manual' ? 'person-add-outline' : 'people-outline'}
              size={18}
            />
          </View>
          <View style={styles.sourceSelectCopy}>
            <Text
              style={[
                styles.sourceSelectLabel,
                memberSource ? null : styles.sourceSelectPlaceholder,
              ]}
            >
              {memberSource?.kind === 'manual'
                ? copy.addMembersManually
                : selectedSavedGroup?.name ?? copy.memberSourcePlaceholder}
            </Text>
            {memberSource?.kind === 'manual' ? (
              <Text style={styles.sourceSelectMeta}>{copy.manualMemberSourceMeta}</Text>
            ) : selectedSavedGroup ? (
              <Text style={styles.sourceSelectMeta}>
                {copy.copiedMemberSourceMeta(selectedSavedGroup.memberCount)}
              </Text>
            ) : null}
          </View>
          <Ionicons
            color="#333333"
            name={isSourceOpen ? 'chevron-up' : 'chevron-down'}
            size={20}
          />
        </Pressable>

        {isSourceOpen ? (
          <View style={styles.sourceDropdown}>
            <TextInput
              onChangeText={setSourceSearchQuery}
              placeholder={copy.searchMemberSourcePlaceholder}
              placeholderTextColor="#8a8a8a"
              style={styles.sourceDropdownSearch}
              value={sourceSearchQuery}
            />
            <Pressable
              onPress={() => selectMemberSource({ kind: 'manual' })}
              style={[
                styles.sourceOption,
                memberSource?.kind === 'manual' ? styles.sourceOptionSelected : null,
              ]}
            >
              <View style={styles.sourceOptionIcon}>
                <Ionicons color="#333333" name="person-add-outline" size={18} />
              </View>
              <View style={styles.sourceOptionCopy}>
                <Text style={styles.sourceOptionTitle}>{copy.addMembersManually}</Text>
                <Text style={styles.sourceOptionMeta}>{copy.manualMemberSourceMeta}</Text>
              </View>
              {memberSource?.kind === 'manual' ? (
                <Text style={styles.sourceOptionCheck}>✓</Text>
              ) : null}
            </Pressable>

            {filteredSavedGroups.length === 0 ? (
              <Text style={styles.sourceDropdownEmpty}>{copy.noMatchingMemberSources}</Text>
            ) : (
              filteredSavedGroups.map((group) => {
                const isSelected =
                  memberSource?.kind === 'saved' && memberSource.savedGroupId === group.id;

                return (
                  <Pressable
                    key={group.id}
                    onPress={() =>
                      selectMemberSource({ kind: 'saved', savedGroupId: group.id })
                    }
                    style={[styles.sourceOption, isSelected ? styles.sourceOptionSelected : null]}
                  >
                    <View style={styles.sourceOptionIcon}>
                      <Ionicons color="#333333" name="people-outline" size={18} />
                    </View>
                    <View style={styles.sourceOptionCopy}>
                      <Text style={styles.sourceOptionTitle}>{group.name}</Text>
                      <Text style={styles.sourceOptionMeta}>
                        {copy.copiedMemberSourceMeta(group.memberCount)}
                      </Text>
                    </View>
                    {isSelected ? <Text style={styles.sourceOptionCheck}>✓</Text> : null}
                  </Pressable>
                );
              })
            )}
          </View>
        ) : null}

        {memberSource?.kind === 'manual' ? (
          <DraftMembersEditor
            copy={copy}
            members={manualMembers}
            onChange={setManualMembers}
          />
        ) : null}
      </View>
    </ScreenScaffold>
  );
}
