import type { StackHeaderProps } from '@react-navigation/stack';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { sharedStyles as styles } from '../styles/sharedStyles';
import { useSplitmate } from '../state/SplitmateProvider';

function getTitle(
  routeName: string,
  appTitle: string,
  billGroupsLabel: string,
  groupsLabel: string,
  settingsLabel: string,
  membersLabel: string,
  billsLabel: string,
  aiBillCreationTitle: string,
  newBillLabel: string,
  newBillGroupLabel: string,
  newSavedGroupLabel: string,
  groupName?: string,
  persistedBillName?: string,
  billId?: string,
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
    return groupName ?? membersLabel;
  }

  if (routeName === 'MemberDetail') {
    return groupName ?? membersLabel;
  }

  if (routeName === 'Bills') {
    return groupName ?? billsLabel;
  }

  if (routeName === 'Transfers') {
    return groupName ?? appTitle;
  }

  if (routeName === 'AiBillCreation') {
    return aiBillCreationTitle;
  }

  if (routeName === 'BillEditor') {
    return billId ? persistedBillName?.trim() || newBillLabel : newBillLabel;
  }

  return groupName ?? appTitle;
}

export function AppHeader({ navigation, options, route }: StackHeaderProps) {
  const { groupDetail, billDraft, copy } = useSplitmate();
  const billEditorParams =
    route.name === 'BillEditor' ? (route.params as { billId?: string } | undefined) : undefined;
  const persistedBillName =
    billEditorParams?.billId
      ? billDraft?.billId === billEditorParams.billId
        ? billDraft.name
        : groupDetail?.bills.find((bill) => bill.id === billEditorParams.billId)?.name
      : undefined;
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
    copy.aiBillCreationTitle,
    copy.newBill,
    copy.createGroup,
    copy.createSavedGroup,
    memberDetailParams?.memberName ?? groupDetail?.group.name,
    persistedBillName,
    billDraft?.billId,
    savedGroupParams?.savedGroupName
  );
  const title =
    route.name === 'BillGroupSettings'
      ? copy.groupSettings
      : route.name === 'SavedGroupSettings'
        ? copy.savedGroupSettings
        : route.name === 'Transfers'
          ? copy.transferHistory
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
    tintColor: '#111111',
  });

  return (
    <SafeAreaView edges={['top']} style={styles.headerSafeArea}>
      <View style={styles.appHeader}>
        <View style={styles.headerSide}>
          {canGoBack ? (
            <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
              <Text style={styles.backButtonLabel}>{'←'}</Text>
            </Pressable>
          ) : null}
        </View>
        <Text ellipsizeMode="tail" numberOfLines={1} style={styles.headerTitle}>
          {title}
        </Text>
        <View style={[styles.headerSide, styles.headerSideRight]}>
          {configuredHeaderRight ??
            (createRouteName ? (
              <Pressable
                accessibilityLabel={createAccessibilityLabel}
                accessibilityRole="button"
                onPress={() => navigation.navigate(createRouteName)}
                style={styles.headerAddButton}
              >
                <Text style={styles.headerAddButtonLabel}>＋</Text>
              </Pressable>
            ) : null)}
        </View>
      </View>
    </SafeAreaView>
  );
}
