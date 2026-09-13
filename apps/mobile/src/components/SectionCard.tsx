import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { sharedStyles as styles } from '../styles/sharedStyles';

type SectionCardProps = {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  hideBottomDivider?: boolean;
  children: ReactNode;
};

export function SectionCard({
  title,
  subtitle,
  action,
  hideBottomDivider = false,
  children,
}: SectionCardProps) {
  void subtitle;

  return (
    <View style={[styles.card, hideBottomDivider ? styles.cardWithoutBottomDivider : null]}>
      <View style={styles.cardHeader}>
        <View style={styles.cardHeaderCopy}>
          <Text style={styles.cardTitle}>{title}</Text>
          {/* Future subtitle copy lives at the callsites but is intentionally hidden for now. */}
        </View>
        {action}
      </View>
      {children}
    </View>
  );
}
