import { NavigationBar } from 'expo-navigation-bar';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import { LaunchScreen } from '@/components/launch-screen';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { DATABASE_NAME, migrate } from '@/storage/database';

// L'écran natif reste en place jusqu'à ce que LaunchScreen soit prêt à prendre la suite.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [launching, setLaunching] = useState(true);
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
        <DatabaseReady onReady={setReady} />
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
      {launching && <LaunchScreen ready={ready} onDone={() => setLaunching(false)} />}
    </ThemeProvider>
  );
}

/** SQLiteProvider n'affiche ses enfants qu'une fois la base ouverte et à jour. */
function DatabaseReady({ onReady }: { onReady: (ready: boolean) => void }) {
  useEffect(() => onReady(true), [onReady]);
  return null;
}
