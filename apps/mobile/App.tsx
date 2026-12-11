import { StatusBar } from 'expo-status-bar';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DialogHost } from './src/components/DialogHost';
import { AppNavigator } from './src/navigation/AppNavigator';
import { SplitmateProvider } from './src/state/SplitmateProvider';

export default function App() {
  return (
    <SafeAreaProvider>
      <KeyboardProvider>
        <SplitmateProvider>
          <StatusBar style="light" />
          <AppNavigator />
          <DialogHost />
        </SplitmateProvider>
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}
