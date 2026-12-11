import { Image, StyleSheet, Text, View } from 'react-native';

import { ScreenScaffold } from '../components/ScreenScaffold';
import { SectionHeader } from '../components/SectionHeader';
import { SegmentedControl } from '../components/SegmentedControl';
import { useSplitmate } from '../state/SplitmateProvider';
import { colors } from '../theme';

export function SettingsScreen() {
  const { language, changeLanguage, copy } = useSplitmate();

  return (
    <ScreenScaffold>
      <View style={styles.app}>
        <Image
          accessibilityIgnoresInvertColors
          source={require('../../assets/splitmate_icon_1024x1024.png')}
          style={styles.icon}
        />
        <Text style={styles.name}>{copy.appTitle}</Text>
      </View>
      <View style={styles.card}>
        <SectionHeader title={copy.languageSetting} />
        <SegmentedControl
          onChange={changeLanguage}
          options={[
            { key: 'zh', label: '简体中文' },
            { key: 'en', label: 'English' },
          ]}
          value={language}
        />
      </View>
    </ScreenScaffold>
  );
}

const styles = StyleSheet.create({
  app: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 20,
  },
  icon: {
    borderRadius: 24,
    height: 96,
    width: 96,
  },
  name: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '900',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    gap: 14,
    padding: 18,
  },
});
