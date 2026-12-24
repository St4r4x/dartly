import { NavigationBar } from 'expo-navigation-bar';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { DATABASE_NAME, migrate } from '@/storage/database';

export default function RootLayout() {
  const theme = useTheme();
  const base = useColorScheme() === 'dark' ? DarkTheme : DefaultTheme;

  return (
    <ThemeProvider
      value={{
        ...base,
        colors: {
          ...base.colors,
          primary: theme.accent,
          background: theme.background,
          card: theme.background,
          text: theme.text,
          border: theme.border,
        },
      }}>
      {/* Sans elles, Android garde des icônes blanches, illisibles sur le thème clair. */}
      <StatusBar style="auto" />
      <NavigationBar style="auto" />
      <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrate}>
        <Stack screenOptions={{ headerBackTitle: 'Retour', headerShadowVisible: false }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="x01" options={{ title: 'Partie' }} />
          <Stack.Screen name="match" options={{ title: 'Partie' }} />
          <Stack.Screen name="drill/[id]" options={{ title: 'Exercice' }} />
          <Stack.Screen name="analysis/[id]" options={{ title: 'Analyse du lancer' }} />
          <Stack.Screen name="goal" options={{ title: 'Mon objectif', presentation: 'modal' }} />
          <Stack.Screen name="settings" options={{ title: 'Mon profil', presentation: 'modal' }} />
        </Stack>
      </SQLiteProvider>
    </ThemeProvider>
  );
}
