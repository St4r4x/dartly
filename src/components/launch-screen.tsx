import { NavigationBar } from 'expo-navigation-bar';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import Animated, { css, useReducedMotion } from 'react-native-reanimated';
import Svg, { G, Line, Path, Rect } from 'react-native-svg';

import { Colors } from '@/constants/theme';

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
      accessibilityLabel="Dartly se charge"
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
          <View style={styles.bull}>
            <Animated.View style={styles.dart}>
              <Dart />
            </Animated.View>
          </View>
          <Animated.Text style={styles.name}>Dartly</Animated.Text>
        </>
      )}
    </Animated.View>
  );
}

const DART_SIZE = 90;

/** Fléchette vue de trois quarts, la pointe dans le coin en haut à gauche. */
function Dart() {
  return (
    <Svg width={DART_SIZE} height={DART_SIZE} viewBox="0 0 90 90">
      <G transform="rotate(48)">
        <Line x1={0} y1={0} x2={22} y2={0} stroke="#DDE3E6" strokeWidth={2.5} strokeLinecap="round" />
        <Rect x={20} y={-5} width={36} height={10} rx={4} fill="#AEB8BD" />
        {[27, 33, 39, 45].map((x) => (
          <Line key={x} x1={x} y1={-5} x2={x} y2={5} stroke="#7B868C" strokeWidth={2} />
        ))}
        <Line x1={55} y1={0} x2={82} y2={0} stroke="#EEF2EF" strokeWidth={4} />
        <Path d="M74 0 L86 -17 L108 -17 L102 0 Z" fill="#EE6A5E" />
        <Path d="M74 0 L86 17 L108 17 L102 0 Z" fill="#C8372D" />
      </G>
    </Svg>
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
  /** Point sans taille au centre de la cible : la pointe de la fléchette y arrive. */
  bull: { position: 'absolute', width: 0, height: 0 },
  dart: {
    width: DART_SIZE,
    height: DART_SIZE,
    transformOrigin: 'top left',
    animationName: {
      from: { opacity: 0, transform: [{ translateX: 200 }, { translateY: 300 }, { scale: 2.4 }] },
      '35%': { opacity: 1 },
      to: { opacity: 1, transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }] },
    },
    animationDuration: FLIGHT_MS,
    animationTimingFunction: 'ease-in',
    animationFillMode: 'both',
  },
  name: {
    position: 'absolute',
    top: '50%',
    marginTop: BOARD / 2 + 28,
    color: Colors.dark.text,
    fontSize: 36,
    lineHeight: 44,
    fontWeight: '700',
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
