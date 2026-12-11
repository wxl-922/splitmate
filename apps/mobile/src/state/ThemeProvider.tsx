import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Appearance, Platform, StyleSheet } from 'react-native';

import { getAppSetting, setAppSetting } from '../lib/database';
import { palettes, type Colors, type ThemeName } from '../theme';

type ThemeContextValue = {
  theme: ThemeName;
  changeTheme: (theme: ThemeName) => void;
};

// The default covers the loading screen, which shows before the saved theme can be read.
// Light, to match the default theme.
const ThemeContext = createContext<ThemeContextValue>({
  theme: 'light',
  changeTheme: () => {},
});

function loadTheme(): ThemeName {
  return getAppSetting('theme') === 'dark' ? 'dark' : 'light';
}

/** Reads the saved theme as it mounts, so it has to be rendered once the database is ready. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState(loadTheme);

  // Makes the keyboard and the system bars match.
  useEffect(() => {
    if (Platform.OS !== 'web') {
      Appearance.setColorScheme(theme);
    }
  }, [theme]);

  function changeTheme(nextTheme: ThemeName) {
    setAppSetting('theme', nextTheme);
    setTheme(nextTheme);
  }

  return <ThemeContext.Provider value={{ theme, changeTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}

export function useColors() {
  return palettes[useTheme().theme];
}

/** Like `StyleSheet.create`, but returns a hook that gives the styles for the current theme. */
export function createThemedStyles<
  T extends StyleSheet.NamedStyles<T> | StyleSheet.NamedStyles<any>,
>(build: (colors: Colors) => T & StyleSheet.NamedStyles<any>) {
  const styles: Record<ThemeName, T> = {
    light: StyleSheet.create<T>(build(palettes.light)),
    dark: StyleSheet.create<T>(build(palettes.dark)),
  };

  return function useThemedStyles() {
    return styles[useTheme().theme];
  };
}
