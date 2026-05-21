import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';

import { AppHeader } from '../components/AppHeader';
import { AiBillCreationScreen } from '../screens/AiBillCreationScreen';
import { BillEditorScreen } from '../screens/BillEditorScreen';
import { BillsScreen } from '../screens/BillsScreen';
import { GroupDetailScreen } from '../screens/GroupDetailScreen';
import { GroupsScreen } from '../screens/GroupsScreen';
import { MembersScreen } from '../screens/MembersScreen';
import type { RootStackParamList } from './types';

const Stack = createStackNavigator<RootStackParamList>();

export function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
      initialRouteName="Groups"
      screenOptions={{
        animation: 'slide_from_right',
        cardStyle: { backgroundColor: '#f4f4f4' },
        header: (props) => <AppHeader {...props} />,
      }}
      >
        <Stack.Screen name="Groups" component={GroupsScreen} />
        <Stack.Screen name="GroupDetail" component={GroupDetailScreen} />
        <Stack.Screen name="Members" component={MembersScreen} />
        <Stack.Screen name="Bills" component={BillsScreen} />
        <Stack.Screen name="AiBillCreation" component={AiBillCreationScreen} />
        <Stack.Screen name="BillEditor" component={BillEditorScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
