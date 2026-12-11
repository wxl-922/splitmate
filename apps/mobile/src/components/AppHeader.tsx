import type { StackHeaderProps } from '@react-navigation/stack';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSplitmate } from '../state/SplitmateProvider';
import { useColors } from '../state/ThemeProvider';
import { useSharedStyles } from '../styles/sharedStyles';
import { HeaderIconButton } from './HeaderIconButton';

function getTitle(
  routeName: string,
  appTitle: string,
  billGroupsLabel: string,
  groupsLabel: string,
  settingsLabel: string,
  membersLabel: string,
  billsLabel: string,
  aiBillCreationTitle: string,
  newBillGroupLabel: string,
  newSavedGroupLabel: string,
  groupName?: string,
  savedGroupName?: string
) {
  if (routeName === 'Groups') {
    return billGroupsLabel;
  }

  if (routeName === 'CreateBillGroup') {
    return newBillGroupLabel;
  }

  if (routeName === 'SavedGroups') {
    return groupsLabel;
  }

  if (routeName === 'CreateSavedGroup') {
    return newSavedGroupLabel;
  }

  if (routeName === 'SavedGroupDetail') {
    return savedGroupName ?? groupsLabel;
  }

  if (routeName === 'Settings') {
    return settingsLabel;
  }

  if (routeName === 'Members') {
    return membersLabel;
  }

  if (routeName === 'MemberDetail') {
    return groupName ?? membersLabel;
  }

  if (routeName === 'Bills') {
    return billsLabel;
  }

  if (routeName === 'Transfers') {
    return groupName ?? appTitle;
  }

  if (routeName === 'AiBillCreation') {
    return aiBillCreationTitle;
  }

  return groupName ?? appTitle;
}

export function AppHeader({ navigation, options, route }: StackHeaderProps) {
  const colors = useColors();
  const styles = useSharedStyles();
  const { groupDetail, copy } = useSplitmate();
  const savedGroupParams =
    route.name === 'SavedGroupDetail'
      ? (route.params as { savedGroupName?: string } | undefined)
      : undefined;
  const memberDetailParams =
    route.name === 'MemberDetail'
      ? (route.params as { memberName?: string } | undefined)
      : undefined;
  const defaultTitle = getTitle(
    route.name,
    copy.appTitle,
    copy.billGroupsTab,
    copy.groupsTab,
    copy.settingsTab,
    copy.members,
    copy.bills,
    copy.aiBillShort,
    copy.createGroup,
    copy.createSavedGroup,
    memberDetailParams?.memberName ?? groupDetail?.group.name,
    savedGroupParams?.savedGroupName
  );
  const title =
    route.name === 'BillGroupSettings'
      ? copy.groupSettings
      : route.name === 'SavedGroupSettings'
        ? copy.savedGroupSettings
        : route.name === 'Transfers'
          ? copy.transfersShort
          : route.name === 'AiSettings'
            ? copy.aiSettingsTitle
            : defaultTitle;
  const isRootScreen =
    route.name === 'Groups' || route.name === 'SavedGroups' || route.name === 'Settings';
  const canGoBack = !isRootScreen && navigation.canGoBack();
  const createRouteName =
    route.name === 'Groups'
      ? 'CreateBillGroup'
      : route.name === 'SavedGroups'
        ? 'CreateSavedGroup'
        : null;
  const createAccessibilityLabel =
    route.name === 'Groups' ? copy.createGroup : copy.createSavedGroup;
  const configuredHeaderRight = options.headerRight?.({
    canGoBack,
    tintColor: colors.text,
  });

  return (
    <SafeAreaView edges={['top']} style={styles.headerSafeArea}>
      <View style={styles.appHeader}>
        {isRootScreen ? null : (
          <View style={styles.headerSide}>
            {canGoBack ? (
              <HeaderIconButton
                icon="chevron-back"
                label={copy.back}
                onPress={() => navigation.goBack()}
              />
            ) : null}
          </View>
        )}
        <Text
          ellipsizeMode="tail"
          numberOfLines={1}
          style={[styles.headerTitle, isRootScreen ? styles.headerRootTitle : null]}
        >
          {title}
        </Text>
        <View style={[styles.headerSide, styles.headerSideRight]}>
          {configuredHeaderRight}
          {createRouteName ? (
            <HeaderIconButton
              accent
              icon="add"
              label={createAccessibilityLabel}
              onPress={() => navigation.navigate(createRouteName)}
            />
          ) : null}
        </View>
      </View>
    </SafeAreaView>
  );
}
