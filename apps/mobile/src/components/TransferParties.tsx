import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';

import { useColors } from '../state/ThemeProvider';
import type { SettlementTransfer } from '../types';
import { MemberAvatar } from './MemberAvatar';

type TransferPartiesProps = {
  transfer: Pick<
    SettlementTransfer,
    'fromMemberAvatar' | 'fromMemberName' | 'toMemberAvatar' | 'toMemberName'
  >;
};

/** Sender and receiver avatars with an arrow between them. */
export function TransferParties({ transfer }: TransferPartiesProps) {
  const colors = useColors();
  return (
    <View style={styles.row}>
      <MemberAvatar avatar={transfer.fromMemberAvatar} name={transfer.fromMemberName} size={26} />
      <Ionicons color={colors.textMuted} name="arrow-forward" size={16} />
      <MemberAvatar avatar={transfer.toMemberAvatar} name={transfer.toMemberName} size={26} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
});
