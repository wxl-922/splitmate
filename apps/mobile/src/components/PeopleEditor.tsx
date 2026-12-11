import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useSplitmate } from '../state/SplitmateProvider';
import { createThemedStyles, useColors } from '../state/ThemeProvider';
import type { Person } from '../types';
import { MemberAvatar } from './MemberAvatar';
import { MemberSheet, type PersonInput } from './MemberSheet';

type PeopleEditorProps = {
  people: Person[];
  onSave: (input: PersonInput) => string | null;
  onRemove: (id: string) => void;
  getRemovalBlocker?: (person: Person) => string | undefined;
};

const AVATAR_SIZE = 60;

/** Everyone in a group as a grid. Tapping someone, or "add", opens the member sheet. */
export function PeopleEditor({ people, onSave, onRemove, getRemovalBlocker }: PeopleEditorProps) {
  const colors = useColors();
  const styles = useStyles();
  const { copy } = useSplitmate();
  const [sheet, setSheet] = useState<{ person?: Person } | null>(null);

  return (
    <View style={styles.grid}>
      <Pressable
        accessibilityLabel={copy.addMember}
        accessibilityRole="button"
        onPress={() => setSheet({})}
        style={styles.tile}
      >
        <View style={styles.addCircle}>
          <Ionicons color={colors.accentInk} name="add" size={30} />
        </View>
        <Text numberOfLines={1} style={[styles.name, styles.addLabel]}>
          {copy.add}
        </Text>
      </Pressable>
      {people.map((person) => (
        <Pressable
          accessibilityHint={copy.editMember}
          accessibilityLabel={person.name}
          accessibilityRole="button"
          key={person.id}
          onPress={() => setSheet({ person })}
          style={styles.tile}
        >
          <MemberAvatar
            avatar={person.avatar}
            backdrop={colors.surface}
            name={person.name}
            size={AVATAR_SIZE}
          />
          <Text numberOfLines={1} style={styles.name}>
            {person.name}
          </Text>
        </Pressable>
      ))}
      {sheet ? (
        <MemberSheet
          onClose={() => setSheet(null)}
          onRemove={onRemove}
          onSave={onSave}
          person={sheet.person}
          removalBlocker={sheet.person ? getRemovalBlocker?.(sheet.person) : undefined}
        />
      ) : null}
    </View>
  );
}

const useStyles = createThemedStyles((colors) => ({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
    rowGap: 20,
  },
  tile: {
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 4,
    width: '25%',
  },
  addCircle: {
    alignItems: 'center',
    borderColor: colors.accentInk,
    borderRadius: AVATAR_SIZE / 2,
    borderStyle: 'dashed',
    borderWidth: 2,
    height: AVATAR_SIZE,
    justifyContent: 'center',
    width: AVATAR_SIZE,
  },
  name: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
    maxWidth: '100%',
  },
  addLabel: {
    color: colors.accentInk,
  },
}));
