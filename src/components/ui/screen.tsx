import { Stack, useIsFocused } from 'expo-router';
import type { PropsWithChildren, ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Wedges } from '@/components/board/wedges';
import { Fonts, MAX_CONTENT_WIDTH, Spacing, type Tone, Tones } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { SystemBar } from './system-bar';
import { Text } from './text';
import { Toned } from './toned';

type Props = PropsWithChildren<{
  /** Couleur du haut de l'écran. */
  tone: Tone;
  /** Écran d'onglet : il n'a pas d'en-tête natif, le titre s'affiche dans la page. */
  tabTitle?: string;
  headerRight?: ReactNode;
  /** Contenu posé sur la couleur, sous le titre. */
  hero?: ReactNode;
  /** Effets par-dessus tout l'écran. */
  overlay?: ReactNode;
}>;

const ART = 560;

export function Screen({ tone, tabTitle, headerRight, hero, overlay, children }: Props) {
  const theme = useTheme();
  const toned = Tones[tone];
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const isTab = tabTitle !== undefined;
  // Sur Android, les onglets natifs réservent déjà le bas, et l'en-tête natif le haut.
  const top = isTab ? insets.top : 0;
  const bottom = Platform.OS === 'ios' || !isTab ? insets.bottom : 0;

  // La cible du fond tourne quand on fait défiler la page.
  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => scroll.set(e.contentOffset.y));
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${scroll.get() / 9}deg` }] }));

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      {/* Les onglets restent montés : seul celui qu'on voit choisit la couleur des icônes système. */}
      {focused && <SystemBar light={tone === 'sisal'} color={toned.background} />}
      {!isTab && (
        <Stack.Screen
          options={{
            headerStyle: { backgroundColor: toned.background },
            headerTintColor: toned.text,
            headerTitleStyle: { fontFamily: Fonts.display, fontSize: 24 },
          }}
        />
      )}
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: bottom + Spacing.xl }}>
        <Toned tone={tone} style={[styles.hero, { paddingTop: top + (isTab ? Spacing.md : 0) }]}>
          {/* Prolonge la couleur quand iOS laisse tirer la page vers le bas. */}
          <View style={[styles.above, { backgroundColor: toned.background }]} />
          {(isTab || hero) && (
            <Animated.View style={[styles.art, { top: (isTab ? 60 : 0) - ART / 2 }, spin]}>
              <Wedges size={ART} color={toned.surface} opacity={0.55} />
            </Animated.View>
          )}
          <View style={styles.content}>
            {isTab && (
              <View style={styles.header}>
                <Text variant="title" accessibilityRole="header" style={styles.title}>
                  {tabTitle}
                </Text>
                {headerRight}
              </View>
            )}
            {hero}
          </View>
        </Toned>
        <View style={[styles.content, styles.body]}>{children}</View>
      </Animated.ScrollView>
      {isTab && <View style={[styles.strip, { height: insets.top, backgroundColor: toned.background }]} />}
      {overlay}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  hero: { overflow: 'hidden', paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg },
  above: { position: 'absolute', left: 0, right: 0, top: -600, height: 600 },
  // Sous un en-tête natif, la cible se lève depuis le bord : sinon elle paraît coupée.
  art: { position: 'absolute', right: -ART / 2 + 30 },
  content: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center', gap: Spacing.lg },
  body: { padding: Spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  title: { flex: 1, fontSize: 48, lineHeight: 54 },
  strip: { position: 'absolute', top: 0, left: 0, right: 0 },
});
