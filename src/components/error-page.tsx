import type { ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { type ReactNode, useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackupCard } from '@/components/backup-card';
import { Button, Card, Text } from '@/components/ui';
import { MAX_CONTENT_WIDTH, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Remplace une page qui n'a pas pu s'afficher. Le reste de l'app marche toujours. */
export function ScreenError({ error, retry }: ErrorBoundaryProps) {
  return (
    <ErrorPage
      title="Cette page ne s’affiche pas"
      advice="Réessaie. Si ça continue, une donnée enregistrée est sans doute abîmée : restaure ta dernière sauvegarde."
      error={error}
      retry={retry}>
      <BackupCard restoreOnly onRestored={retry} />
    </ErrorPage>
  );
}

/** Dernier recours, quand la base elle-même ne s'ouvre pas : la restauration n'est pas possible d'ici. */
export function AppError({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => SplashScreen.hide(), []);
  return (
    <ErrorPage
      title="Dartly ne démarre pas"
      advice="Réessaie. Si ça continue, réinstalle l’app, puis restaure ta dernière sauvegarde depuis « Mon profil »."
      error={error}
      retry={retry}
    />
  );
}

function ErrorPage({
  title,
  advice,
  error,
  retry,
  children,
}: ErrorBoundaryProps & { title: string; advice: string; children?: ReactNode }) {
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
          <Button title="Réessayer" onPress={() => void retry()} />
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
