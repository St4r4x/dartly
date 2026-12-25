import type { ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { type ReactNode, useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackupCard } from '@/components/backup-card';
import { SafeAreas } from '@/components/safe-areas';
import { Button, Card, Text } from '@/components/ui';
import { MAX_CONTENT_WIDTH, Spacing } from '@/constants/theme';
import { useTexts } from '@/hooks/use-language';
import { useTheme } from '@/hooks/use-theme';

/** Remplace une page qui n'a pas pu s'afficher. Le reste de l'app marche toujours. */
export function ScreenError({ error, retry }: ErrorBoundaryProps) {
  const { errors } = useTexts();
  return (
    <ErrorPage
      title={errors.screen}
      advice={errors.screenText}
      error={error}
      retry={retry}>
      <BackupCard restoreOnly onRestored={retry} />
    </ErrorPage>
  );
}

/** Dernier recours, quand la base elle-même ne s'ouvre pas : la restauration n'est pas possible d'ici. */
export function AppError({ error, retry }: ErrorBoundaryProps) {
  const { errors } = useTexts();
  useEffect(() => SplashScreen.hide(), []);
  return (
    <SafeAreas>
      <ErrorPage
        title={errors.app}
        advice={process.env.EXPO_OS === 'web' ? errors.webText : errors.appText}
        error={error}
        retry={retry}
      />
    </SafeAreas>
  );
}

function ErrorPage({
  title,
  advice,
  error,
  retry,
  children,
}: ErrorBoundaryProps & { title: string; advice: string; children?: ReactNode }) {
  const t = useTexts();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={{ paddingTop: insets.top, paddingBottom: insets.bottom }}>
      <View style={styles.content}>
        <Card tone="red" accessibilityRole="alert">
          <Text variant="title">{title}</Text>
          <Text>{advice}</Text>
          <Button title={t.retry} onPress={() => void retry()} />
          <Text variant="caption">{error.message}</Text>
        </Card>
        {children}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center', gap: Spacing.lg, padding: Spacing.lg },
});
