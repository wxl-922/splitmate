import type { StackHeaderProps } from '@react-navigation/stack';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { sharedStyles as styles } from '../styles/sharedStyles';
import { useSplitmate } from '../state/SplitmateProvider';

function getTitle(
  routeName: string,
  appTitle: string,
  membersLabel: string,
  billsLabel: string,
  aiBillCreationTitle: string,
  newBillLabel: string,
  groupName?: string,
  persistedBillName?: string,
  billId?: string
) {
  if (routeName === 'Groups') {
    return appTitle;
  }

  if (routeName === 'Members') {
    return groupName ?? membersLabel;
  }

  if (routeName === 'Bills') {
    return groupName ?? billsLabel;
  }

  if (routeName === 'AiBillCreation') {
    return aiBillCreationTitle;
  }

  if (routeName === 'BillEditor') {
    return billId ? persistedBillName?.trim() || newBillLabel : newBillLabel;
  }

  return groupName ?? appTitle;
}

export function AppHeader({ navigation, route }: StackHeaderProps) {
  const { groupDetail, billDraft, copy, toggleLanguage } = useSplitmate();
  const billEditorParams =
    route.name === 'BillEditor' ? (route.params as { billId?: string } | undefined) : undefined;
  const persistedBillName =
    billEditorParams?.billId
      ? groupDetail?.bills.find((bill) => bill.id === billEditorParams.billId)?.name
      : undefined;
  const title = getTitle(
    route.name,
    copy.appTitle,
    copy.members,
    copy.bills,
    copy.aiBillCreationTitle,
    copy.newBill,
    groupDetail?.group.name,
    persistedBillName,
    billDraft?.billId
  );
  const canGoBack = navigation.canGoBack();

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
          <Pressable onPress={toggleLanguage} style={styles.languageButton}>
            <Text style={styles.languageButtonLabel}>{copy.languageToggleLabel}</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}
