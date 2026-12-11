import { StyleSheet, Text, View } from 'react-native';

import { getAvatarBackground, getAvatarLetter } from '../lib/avatar';
import { AvatarLetter } from './AvatarLetter';

type MemberAvatarProps = {
  avatar: string;
  name: string;
  size: number;
  /** Puts emoji on a circle of this color too, so they line up with letter avatars. */
  backdrop?: string;
};

/** A member's emoji, or their initial on the color they picked. */
export function MemberAvatar({ avatar, name, size, backdrop }: MemberAvatarProps) {
  const letterBackground = getAvatarBackground(avatar);
  const circle = { borderRadius: size / 2, height: size, width: size };

  // The keys keep Android from reusing one view for both kinds, which loses the rounding.
  // Font scaling is off because the text has to stay inside its fixed circle.
  if (letterBackground) {
    return (
      <View key="letter" style={[styles.box, circle, { backgroundColor: letterBackground }]}>
        <AvatarLetter fontSize={size * 0.5} letter={getAvatarLetter(name)} />
      </View>
    );
  }

  return (
    <View
      key="emoji"
      style={[styles.box, circle, backdrop ? { backgroundColor: backdrop } : null]}
    >
      <Text
        allowFontScaling={false}
        style={[styles.emoji, { fontSize: size * (backdrop ? 0.54 : 0.8) }]}
      >
        {avatar}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  // The glyph is wider than the box on some devices and must not be clipped.
  emoji: {
    flexShrink: 0,
    includeFontPadding: false,
  },
});
