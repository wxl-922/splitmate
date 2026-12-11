import { Pressable, View } from 'react-native';

import { AVATAR_COLORS, AVATAR_OPTIONS, type AvatarColor } from '../constants';
import { createLetterAvatar } from '../lib/avatar';
import { useSplitmate } from '../state/SplitmateProvider';
import { createThemedStyles } from '../state/ThemeProvider';
import { MemberAvatar } from './MemberAvatar';

type AvatarPickerProps = {
  /** The member's name, so the letter options preview their actual initial. */
  name: string;
  value: string;
  onChange: (avatar: string) => void;
};

const COLOR_NAMES = Object.keys(AVATAR_COLORS) as AvatarColor[];

export function AvatarPicker({ name, value, onChange }: AvatarPickerProps) {
  const styles = useStyles();
  const { copy } = useSplitmate();

  function renderOption(avatar: string, label: string) {
    const isSelected = avatar === value;

    return (
      <Pressable
        accessibilityLabel={label}
        accessibilityRole="button"
        accessibilityState={{ selected: isSelected }}
        key={avatar}
        onPress={() => onChange(avatar)}
        style={styles.option}
      >
        <View style={[styles.ring, isSelected ? styles.ringSelected : null]}>
          <MemberAvatar avatar={avatar} name={name.trim() || 'A'} size={28} />
        </View>
      </Pressable>
    );
  }

  return (
    <View>
      <View style={styles.row}>
        {COLOR_NAMES.map((color) =>
          renderOption(createLetterAvatar(color), copy.avatarColors[color])
        )}
      </View>
      <View style={styles.row}>{AVATAR_OPTIONS.map((emoji) => renderOption(emoji, emoji))}</View>
    </View>
  );
}

const useStyles = createThemedStyles((colors) => ({
  row: {
    flexDirection: 'row',
  },
  option: {
    alignItems: 'center',
    flex: 1,
    height: 46,
    justifyContent: 'center',
  },
  ring: {
    borderColor: 'transparent',
    borderRadius: 18,
    borderWidth: 2,
    padding: 2,
  },
  ringSelected: {
    borderColor: colors.accentInk,
  },
}));
