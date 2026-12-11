import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Text, View } from 'react-native';

import { createThemedStyles, useColors } from '../state/ThemeProvider';
import { PrimaryButton } from './PrimaryButton';

type EmptyStateProps = {
  icon: ComponentProps<typeof Ionicons>['name'];
  title: string;
  action?: { label: string; onPress: () => void };
};

export function EmptyState({ icon, title, action }: EmptyStateProps) {
  const colors = useColors();
  const styles = useStyles();

  return (
    <View style={styles.wrap}>
      <View style={styles.icon}>
        <Ionicons color={colors.textMuted} name={icon} size={36} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {action ? (
        <View style={styles.action}>
          <PrimaryButton label={action.label} onPress={action.onPress} />
        </View>
      ) : null}
    </View>
  );
}

const useStyles = createThemedStyles((colors) => ({
  wrap: {
    alignItems: 'center',
    flexGrow: 1,
    gap: 16,
    justifyContent: 'center',
    paddingVertical: 48,
  },
  icon: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 44,
    height: 88,
    justifyContent: 'center',
    width: 88,
  },
  title: {
    color: colors.textSoft,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  action: {
    marginTop: 8,
    minWidth: 200,
  },
}));
