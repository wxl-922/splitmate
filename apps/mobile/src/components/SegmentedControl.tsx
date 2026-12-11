import { Pressable, Text, View } from 'react-native';

import { createThemedStyles } from '../state/ThemeProvider';

type SegmentedControlProps<Key extends string> = {
  options: { key: Key; label: string }[];
  value: Key;
  onChange: (key: Key) => void;
};

export function SegmentedControl<Key extends string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<Key>) {
  const styles = useStyles();

  return (
    <View style={styles.track}>
      {options.map(({ key, label }) => {
        const isActive = key === value;

        return (
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            key={key}
            onPress={() => onChange(key)}
            style={[styles.segment, isActive ? styles.segmentActive : null]}
          >
            <Text
              adjustsFontSizeToFit
              numberOfLines={1}
              style={[styles.label, isActive ? styles.labelActive : null]}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = createThemedStyles((colors) => ({
  track: {
    backgroundColor: colors.sunken,
    borderRadius: 18,
    flexDirection: 'row',
    gap: 4,
    padding: 4,
  },
  segment: {
    alignItems: 'center',
    borderRadius: 14,
    flex: 1,
    height: 44,
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  segmentActive: {
    backgroundColor: colors.text,
  },
  label: {
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: '700',
  },
  labelActive: {
    color: colors.background,
  },
}));
