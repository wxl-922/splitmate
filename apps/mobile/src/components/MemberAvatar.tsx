import { Text, View } from 'react-native';

import { sharedStyles as styles } from '../styles/sharedStyles';

type MemberAvatarProps = {
  avatar: string;
};

export function MemberAvatar({ avatar }: MemberAvatarProps) {
  return (
    <View style={styles.avatarBubble}>
      <Text style={styles.avatarText}>{avatar}</Text>
    </View>
  );
}
