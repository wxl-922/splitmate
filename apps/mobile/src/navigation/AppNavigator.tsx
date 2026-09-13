import Ionicons from '@expo/vector-icons/Ionicons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';

import { AppHeader } from '../components/AppHeader';
import { AiBillCreationScreen } from '../screens/AiBillCreationScreen';
import { BillEditorScreen } from '../screens/BillEditorScreen';
import { BillGroupSettingsScreen } from '../screens/BillGroupSettingsScreen';
import { BillsScreen } from '../screens/BillsScreen';
import { CreateBillGroupScreen } from '../screens/CreateBillGroupScreen';
import { CreateSavedGroupScreen } from '../screens/CreateSavedGroupScreen';
import { GroupDetailScreen } from '../screens/GroupDetailScreen';
import { GroupsScreen } from '../screens/GroupsScreen';
import { MembersScreen } from '../screens/MembersScreen';
import { MemberDetailScreen } from '../screens/MemberDetailScreen';
import { SavedGroupDetailScreen } from '../screens/SavedGroupDetailScreen';
import { SavedGroupSettingsScreen } from '../screens/SavedGroupSettingsScreen';
import { SavedGroupsScreen } from '../screens/SavedGroupsScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { TransfersScreen } from '../screens/TransfersScreen';
import { useSplitmate } from '../state/SplitmateProvider';
import type { RootStackParamList, RootTabParamList } from './types';

const BillsStack = createStackNavigator<RootStackParamList>();
const GroupsStack = createStackNavigator<RootStackParamList>();
const SettingsStack = createStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<RootTabParamList>();

const stackScreenOptions = {
  animation: 'slide_from_right' as const,
  cardStyle: { backgroundColor: '#ffffff' },
  header: (props: Parameters<typeof AppHeader>[0]) => <AppHeader {...props} />,
};

function BillsStackNavigator() {
  return (
    <BillsStack.Navigator initialRouteName="Groups" screenOptions={stackScreenOptions}>
      <BillsStack.Screen name="Groups" component={GroupsScreen} />
      <BillsStack.Screen name="CreateBillGroup" component={CreateBillGroupScreen} />
      <BillsStack.Screen name="GroupDetail" component={GroupDetailScreen} />
      <BillsStack.Screen name="BillGroupSettings" component={BillGroupSettingsScreen} />
      <BillsStack.Screen name="Members" component={MembersScreen} />
      <BillsStack.Screen name="MemberDetail" component={MemberDetailScreen} />
      <BillsStack.Screen name="Bills" component={BillsScreen} />
      <BillsStack.Screen name="Transfers" component={TransfersScreen} />
      <BillsStack.Screen name="AiBillCreation" component={AiBillCreationScreen} />
      <BillsStack.Screen name="BillEditor" component={BillEditorScreen} />
    </BillsStack.Navigator>
  );
}

function GroupsStackNavigator() {
  return (
    <GroupsStack.Navigator initialRouteName="SavedGroups" screenOptions={stackScreenOptions}>
      <GroupsStack.Screen name="SavedGroups" component={SavedGroupsScreen} />
      <GroupsStack.Screen name="CreateSavedGroup" component={CreateSavedGroupScreen} />
      <GroupsStack.Screen name="SavedGroupDetail" component={SavedGroupDetailScreen} />
      <GroupsStack.Screen name="SavedGroupSettings" component={SavedGroupSettingsScreen} />
    </GroupsStack.Navigator>
  );
}

function SettingsStackNavigator() {
  return (
    <SettingsStack.Navigator initialRouteName="Settings" screenOptions={stackScreenOptions}>
      <SettingsStack.Screen name="Settings" component={SettingsScreen} />
    </SettingsStack.Navigator>
  );
}

export function AppNavigator() {
  const { copy } = useSplitmate();

  return (
    <NavigationContainer>
      <Tab.Navigator
        initialRouteName="BillsTab"
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: '#111111',
          tabBarInactiveTintColor: '#8a8a8a',
          tabBarLabelStyle: { fontSize: 12, fontWeight: '700' },
          tabBarStyle: {
            backgroundColor: '#ffffff',
            borderTopColor: '#d4d4d4',
            height: 64,
            paddingBottom: 7,
            paddingTop: 6,
          },
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              color={color}
              name={
                route.name === 'BillsTab'
                  ? 'receipt-outline'
                  : route.name === 'GroupsTab'
                    ? 'people-outline'
                    : 'settings-outline'
              }
              size={size}
            />
          ),
        })}
      >
        <Tab.Screen
          name="BillsTab"
          component={BillsStackNavigator}
          options={{ tabBarLabel: copy.billGroupsTab }}
        />
        <Tab.Screen
          name="GroupsTab"
          component={GroupsStackNavigator}
          options={{ tabBarLabel: copy.groupsTab }}
        />
        <Tab.Screen
          name="SettingsTab"
          component={SettingsStackNavigator}
          options={{ tabBarLabel: copy.settingsTab }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
