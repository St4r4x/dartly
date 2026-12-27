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
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { backButton } from '@/components/back-button';
import { DatabaseGate } from '@/components/database-gate';
import { AppError, ScreenError } from '@/components/error-page';
import { LanguageProvider } from '@/components/language-provider';
import { LaunchScreen } from '@/components/launch-screen';
import { SafeAreas } from '@/components/safe-areas';
import { SheetProvider } from '@/components/sheet';
import { ToastProvider } from '@/components/toast';
import { Fonts } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTexts } from '@/hooks/use-language';
import { useTheme } from '@/hooks/use-theme';
import { DATABASE_NAME, migrate } from '@/storage/database';

// L'écran natif reste en place jusqu'à ce que LaunchScreen soit prêt à prendre la suite.
SplashScreen.preventAutoHideAsync();

export const unstable_settings = {
  /** Une page qui échoue affiche ScreenError à sa place, sans fermer l'app. */
  screenErrorBoundary: ScreenError,
  /** Une page ouverte par son adresse garde un retour vers l'accueil. */
  anchor: '(tabs)',
};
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
    <GestureHandlerRootView>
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
        <DatabaseGate>
          <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrate}>
            <LanguageProvider>
              <SafeAreas>
                <ToastProvider>
                  <SheetProvider>
                    <Ready onReady={setReady} />
                    <Screens />
                  </SheetProvider>
                </ToastProvider>
              </SafeAreas>
            </LanguageProvider>
          </SQLiteProvider>
        </DatabaseGate>
        {launching && <LaunchScreen ready={ready} onDone={() => setLaunching(false)} />}
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

function Screens() {
  const { drill, screens } = useTexts();
  return (
    <Stack screenOptions={{ headerBackTitle: screens.back, headerLeft: backButton, headerShadowVisible: false }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="x01" options={{ title: screens.game }} />
      <Stack.Screen name="match" options={{ title: screens.game }} />
      <Stack.Screen name="checkouts" options={{ title: screens.checkouts }} />
      <Stack.Screen name="drill/[id]" options={{ title: drill }} />
      <Stack.Screen name="session/[id]" options={{ title: screens.game }} />
      <Stack.Screen name="analysis/[id]" options={{ title: screens.analysis }} />
      <Stack.Screen name="goal" options={{ title: screens.goal, presentation: 'modal' }} />
      <Stack.Screen name="settings" options={{ title: screens.profile, presentation: 'modal' }} />
    </Stack>
  );
}

/** Ne s'affiche qu'une fois la base ouverte et à jour, et la langue connue. */
function Ready({ onReady }: { onReady: (ready: boolean) => void }) {
  useEffect(() => onReady(true), [onReady]);
  return null;
}
