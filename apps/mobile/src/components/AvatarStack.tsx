import { Text, View } from 'react-native';

import { createThemedStyles, useColors } from '../state/ThemeProvider';
import type { Person } from '../types';
import { MemberAvatar } from './MemberAvatar';

type AvatarStackProps = {
  people: Person[];
  size: number;
  maxVisible: number;
  /** The color behind the stack, used to cut the overlapping circles apart. */
  background: string;
};

export function AvatarStack({ people, size, maxVisible, background }: AvatarStackProps) {
  const colors = useColors();
  const styles = useStyles();
  const hiddenCount = people.length - maxVisible;

  return (
    <View style={styles.row}>
      {people.slice(0, maxVisible).map((person, index) => (
        <View
          key={person.id}
          style={[
            styles.ring,
            { borderColor: background, borderRadius: size, marginLeft: index ? -size * 0.3 : 0 },
          ]}
        >
          <MemberAvatar
            avatar={person.avatar}
            backdrop={colors.raised}
            name={person.name}
            size={size}
          />
        </View>
      ))}
      {hiddenCount > 0 ? <Text style={styles.hiddenCount}>+{hiddenCount}</Text> : null}
    </View>
  );
}

const useStyles = createThemedStyles((colors) => ({
  row: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  ring: {
    borderWidth: 2,
  },
  hiddenCount: {
    color: colors.textSoft,
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 6,
  },
}));
