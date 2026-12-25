import { NavigationBar } from 'expo-navigation-bar';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import Animated, { css, useReducedMotion } from 'react-native-reanimated';

import { FlyingDart } from '@/components/board/dart';
import { Colors, Fonts } from '@/constants/theme';
import { useTexts } from '@/hooks/use-language';

/** Reprend le fond et la taille de l'écran natif (`app.json`), pour que le passage de l'un à l'autre ne se voie pas. */
const BACKGROUND = Colors.dark.background;
const BOARD = 160;

const FLIGHT_MS = 420;
/** Du début du vol à la fin de l'animation, avec le temps de lire le nom. */
const PLAY_MS = 1150;
/** Sans animation, le temps que l'accueil se dessine derrière. */
const STILL_MS = 500;
const FADE_MS = 250;

/**
 * Écran d'ouverture : une fléchette se plante dans le bull pendant que la base se prépare.
 * Il s'efface quand l'animation est finie et que `ready` est vrai.
 */
export function LaunchScreen({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const { errors } = useTexts();
  const still = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [played, setPlayed] = useState(false);
  const leaving = played && ready;

  useEffect(() => {
    if (!visible) return;
    SplashScreen.hide();
    const timer = setTimeout(() => setPlayed(true), still ? STILL_MS : PLAY_MS);
    return () => clearTimeout(timer);
  }, [visible, still]);

  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(onDone, FADE_MS);
    return () => clearTimeout(timer);
  }, [leaving, onDone]);

  const animated = visible && !still;
  return (
    <Animated.View
      accessible
      accessibilityLabel={errors.loading}
      style={[styles.screen, { opacity: leaving ? 0 : 1 }]}>
      <StatusBar style="light" />
      <NavigationBar style="light" />
      {animated && <Animated.View style={styles.ripple} />}
      <Animated.View style={animated && styles.impact}>
        <Image
          source={require('../../assets/images/splash-icon.png')}
          style={{ width: BOARD, height: BOARD }}
          fadeDuration={0}
          onLoadEnd={() => setVisible(true)}
        />
      </Animated.View>
      {animated && (
        <>
          <View style={styles.center}>
            <FlyingDart x={0} y={0} size={90} duration={FLIGHT_MS} />
          </View>
          <Animated.Text style={styles.name}>Dartly</Animated.Text>
        </>
      )}
    </Animated.View>
  );
}

const styles = css.create({
  screen: {
    position: 'absolute',
    inset: 0,
    backgroundColor: BACKGROUND,
    alignItems: 'center',
    justifyContent: 'center',
    transitionProperty: 'opacity',
    transitionDuration: FADE_MS,
  },
  impact: {
    animationName: {
      '0%': { transform: [{ scale: 1 }] },
      '35%': { transform: [{ scale: 0.93 }] },
      '70%': { transform: [{ scale: 1.03 }] },
      '100%': { transform: [{ scale: 1 }] },
    },
    animationDelay: FLIGHT_MS,
    animationDuration: 320,
    animationTimingFunction: 'ease-out',
  },
  ripple: {
    position: 'absolute',
    width: BOARD,
    height: BOARD,
    borderRadius: BOARD / 2,
    borderWidth: 3,
    borderColor: Colors.dark.accent,
    opacity: 0,
    animationName: {
      from: { opacity: 0.8, transform: [{ scale: 1 }] },
      to: { opacity: 0, transform: [{ scale: 1.7 }] },
    },
    animationDelay: FLIGHT_MS,
    animationDuration: 550,
    animationTimingFunction: 'ease-out',
  },
  /** Point sans taille au centre de la cible. */
  center: { position: 'absolute', width: 0, height: 0 },
  name: {
    position: 'absolute',
    top: '50%',
    marginTop: BOARD / 2 + 28,
    color: Colors.dark.text,
    fontFamily: Fonts.display,
    fontSize: 60,
    lineHeight: 64,
    animationName: {
      from: { opacity: 0, transform: [{ translateY: 14 }] },
      to: { opacity: 1, transform: [{ translateY: 0 }] },
    },
    animationDelay: FLIGHT_MS + 60,
    animationDuration: 320,
    animationTimingFunction: 'ease-out',
    animationFillMode: 'both',
  },
});
