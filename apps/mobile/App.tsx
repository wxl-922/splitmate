import { StatusBar } from 'expo-status-bar';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppNavigator } from './src/navigation/AppNavigator';
import { SplitmateProvider } from './src/state/SplitmateProvider';

export default function App() {
  return (
    <SafeAreaProvider>
      <KeyboardProvider>
        <SplitmateProvider>
          <StatusBar style="dark" />
          <AppNavigator />
        </SplitmateProvider>
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}
