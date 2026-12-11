import { StatusBar } from 'expo-status-bar';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DialogHost } from './src/components/DialogHost';
import { AppNavigator } from './src/navigation/AppNavigator';
import { SplitmateProvider } from './src/state/SplitmateProvider';
import { ThemeProvider, useTheme } from './src/state/ThemeProvider';

function ThemedStatusBar() {
  const { theme } = useTheme();

  return <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <KeyboardProvider>
        <SplitmateProvider>
          <ThemeProvider>
            <ThemedStatusBar />
            <AppNavigator />
            <DialogHost />
          </ThemeProvider>
        </SplitmateProvider>
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}
