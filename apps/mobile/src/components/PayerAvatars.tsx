import { StyleSheet, Text, View } from 'react-native';

import { summarizePayers } from '../lib/payers';
import { colors } from '../theme';
import type { BillDetails } from '../types';
import { MemberAvatar } from './MemberAvatar';

type PayerAvatarsProps = {
  bill: Pick<BillDetails, 'payments'>;
};

export function PayerAvatars({ bill }: PayerAvatarsProps) {
  const { visiblePayers, hiddenCount } = summarizePayers(bill);

  return (
    <View style={styles.row}>
      {visiblePayers.map((payer) => (
        <MemberAvatar
          avatar={payer.memberAvatar}
          key={payer.memberId}
          name={payer.memberName}
          size={18}
        />
      ))}
      {hiddenCount > 0 ? <Text style={styles.hiddenCount}>+{hiddenCount}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 2,
  },
  hiddenCount: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 2,
  },
});
