import type { PropsWithChildren } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MAX_CONTENT_WIDTH, Spacing, TAB_BAR_INSET } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Text } from './text';

type Props = PropsWithChildren<{
  /** Écran d'onglet : affiche son titre et laisse la place à la barre d'onglets. */
  tabTitle?: string;
  headerRight?: React.ReactNode;
}>;

export function Screen({ tabTitle, headerRight, children }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const isTab = tabTitle !== undefined;

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={{
        paddingTop: isTab ? insets.top + Spacing.lg : Spacing.lg,
        paddingBottom: insets.bottom + Spacing.xl + (isTab ? TAB_BAR_INSET : 0),
        paddingHorizontal: Spacing.lg,
      }}>
      <View style={styles.content}>
        {isTab && (
          <View style={styles.header}>
            <Text variant="title" accessibilityRole="header" style={styles.title}>
              {tabTitle}
            </Text>
            {headerRight}
          </View>
        )}
        {children}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center', gap: Spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  title: { flex: 1 },
});
