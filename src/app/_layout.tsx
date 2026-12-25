import { SofiaSans_400Regular } from '@expo-google-fonts/sofia-sans/400Regular';
import { SofiaSans_700Bold } from '@expo-google-fonts/sofia-sans/700Bold';
import { SofiaSansExtraCondensed_900Black } from '@expo-google-fonts/sofia-sans-extra-condensed/900Black';
import { useFonts } from 'expo-font';
import { NavigationBar } from 'expo-navigation-bar';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import { AppError, ScreenError } from '@/components/error-page';
import { LaunchScreen } from '@/components/launch-screen';
import { Fonts } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { DATABASE_NAME, migrate } from '@/storage/database';

// L'écran natif reste en place jusqu'à ce que LaunchScreen soit prêt à prendre la suite.
SplashScreen.preventAutoHideAsync();

/** Une page qui échoue affiche ScreenError à sa place, sans fermer l'app. */
export const unstable_settings = { screenErrorBoundary: ScreenError };
export { AppError as ErrorBoundary };

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [launching, setLaunching] = useState(true);
  const theme = useTheme();
  const [fontsLoaded, fontsError] = useFonts({
    [Fonts.display]: SofiaSansExtraCondensed_900Black,
    [Fonts.body]: SofiaSans_400Regular,
    [Fonts.strong]: SofiaSans_700Bold,
  });
  const base = useColorScheme() === 'dark' ? DarkTheme : DefaultTheme;

  // L'écran natif couvre ce court instant. Sans les polices, l'app marche avec celles du système.
  if (!fontsLoaded && !fontsError) return null;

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
          <Stack.Screen name="checkouts" options={{ title: 'Finitions' }} />
          <Stack.Screen name="drill/[id]" options={{ title: 'Exercice' }} />
          <Stack.Screen name="session/[id]" options={{ title: 'Partie' }} />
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
