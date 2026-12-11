import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { useCallback, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import appConfig from '../../app.json';
import { ScreenScaffold } from '../components/ScreenScaffold';
import { SectionHeader } from '../components/SectionHeader';
import { SettingsList, SettingsOption, SettingsRow } from '../components/SettingsList';
import { ThemeCard } from '../components/ThemeCard';
import { isCompleteAiSettings, normalizeAiSettings } from '../lib/aiSettings';
import type { RootStackParamList } from '../navigation/types';
import { loadStoredAiSettings } from '../services/aiSettingsStore';
import { useSplitmate } from '../state/SplitmateProvider';
import { createThemedStyles, useTheme } from '../state/ThemeProvider';

export function SettingsScreen() {
  const { language, changeLanguage, copy } = useSplitmate();
  const { theme, changeTheme } = useTheme();
  const styles = useStyles();
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  // Shown in place of the key, which never appears outside its own screen.
  const [aiModel, setAiModel] = useState('');

  // Comes back from the AI settings screen with whatever was saved there.
  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      loadStoredAiSettings().then((stored) => {
        if (isActive) {
          setAiModel(isCompleteAiSettings(stored) ? normalizeAiSettings(stored).model : '');
        }
      });

      return () => {
        isActive = false;
      };
    }, [])
  );

  return (
    <ScreenScaffold>
      <View style={styles.section}>
        <SectionHeader title={copy.themeSetting} />
        <View accessibilityRole="radiogroup" style={styles.themes}>
          <ThemeCard
            label={copy.lightTheme}
            onPress={() => changeTheme('light')}
            selected={theme === 'light'}
            theme="light"
          />
          <ThemeCard
            label={copy.darkTheme}
            onPress={() => changeTheme('dark')}
            selected={theme === 'dark'}
            theme="dark"
          />
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader title={copy.languageSetting} />
        <SettingsList>
          <SettingsOption
            glyph="中"
            label="简体中文"
            onPress={() => changeLanguage('zh')}
            selected={language === 'zh'}
          />
          <View style={styles.divider} />
          <SettingsOption
            glyph="En"
            label="English"
            onPress={() => changeLanguage('en')}
            selected={language === 'en'}
          />
        </SettingsList>
      </View>

      <View style={styles.section}>
        <SectionHeader title={copy.aiSettingsSection} />
        <SettingsList>
          <SettingsRow
            icon="sparkles-outline"
            label={copy.aiSettingsTitle}
            onPress={() => navigation.navigate('AiSettings')}
            value={aiModel || copy.aiSettingsNotSet}
          />
        </SettingsList>
      </View>

      <View style={styles.about}>
        <Image
          accessibilityIgnoresInvertColors
          source={require('../../assets/logo/coin-icon.png')}
          style={styles.icon}
        />
        <View>
          <Text style={styles.name}>{copy.appTitle}</Text>
          <Text style={styles.version}>
            {copy.versionLabel} {appConfig.expo.version}
          </Text>
        </View>
      </View>
    </ScreenScaffold>
  );
}

const useStyles = createThemedStyles((colors) => ({
  section: {
    gap: 12,
    marginBottom: 12,
  },
  themes: {
    flexDirection: 'row',
    gap: 14,
  },
  // Starts where the labels do.
  divider: {
    backgroundColor: colors.raised,
    height: StyleSheet.hairlineWidth * 2,
    marginLeft: 70,
  },
  about: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'center',
    // A fixed gap rather than pinned to the bottom: the screen grows when the tab bar hides
    // on the way into a sub-screen, and a pinned block would jump down during the transition.
    marginTop: 20,
  },
  icon: {
    borderRadius: 11,
    height: 44,
    width: 44,
  },
  name: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  version: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
}));
