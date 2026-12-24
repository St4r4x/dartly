import type { PropsWithChildren } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MAX_CONTENT_WIDTH, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Text } from './text';

type Props = PropsWithChildren<{
  /** Écran d'onglet : il n'a pas d'en-tête natif, le titre s'affiche dans la page. */
  tabTitle?: string;
  headerRight?: React.ReactNode;
}>;

export function Screen({ tabTitle, headerRight, children }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const isTab = tabTitle !== undefined;
  // iOS ajuste lui-même le contenu d'un ScrollView (encoche, barre d'onglets).
  // Sur Android, les onglets natifs réservent déjà le bas, et l'en-tête natif le haut.
  const manual = Platform.OS !== 'ios';
  const top = manual && isTab ? insets.top : 0;
  const bottom = manual && !isTab ? insets.bottom : 0;

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        paddingTop: top + Spacing.lg,
        paddingBottom: bottom + Spacing.xl,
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
