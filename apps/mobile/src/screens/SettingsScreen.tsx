import { Pressable, Text, View } from 'react-native';

import { ScreenScaffold } from '../components/ScreenScaffold';
import { SectionCard } from '../components/SectionCard';
import { useSplitmate } from '../state/SplitmateProvider';
import { sharedStyles as styles } from '../styles/sharedStyles';

export function SettingsScreen() {
  const { copy, toggleLanguage } = useSplitmate();

  return (
    <ScreenScaffold>
      <SectionCard title={copy.languageSetting}>
        <View style={styles.inlineStatRow}>
          <Text style={styles.inlineStatLabel}>{copy.languageSetting}</Text>
          <Text style={styles.inlineStatValue}>{copy.currentLanguage}</Text>
        </View>
        <Pressable onPress={toggleLanguage} style={styles.primaryButton}>
          <Text style={styles.primaryButtonLabel}>{copy.languageToggleLabel}</Text>
        </Pressable>
      </SectionCard>
    </ScreenScaffold>
  );
}
