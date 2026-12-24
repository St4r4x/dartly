import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { sector } from '@/components/board/geometry';
import { Board } from '@/constants/theme';

const COLORS = [Board.yellow, Board.red, Board.green, Board.sisal];
const COUNT = 30;
/** Un segment de l'anneau des doubles, le premier en haut de la cible. */
const SEGMENT = sector(0, 140, 170);

type Piece = { left: number; delay: number; duration: number; turns: number; drift: number; color: string; size: number };

const random = (min: number, max: number) => min + Math.random() * (max - min);

/** Pluie de segments de cible, pour les victoires. */
export function FallingSegments() {
  const still = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const [pieces] = useState<Piece[]>(() =>
    Array.from({ length: COUNT }, (_, i) => ({
      left: random(0, 1),
      delay: random(0, 700),
      duration: random(1700, 3000),
      turns: random(-2.5, 2.5) * 360,
      drift: random(-60, 60),
      color: COLORS[i % COLORS.length],
      size: random(20, 40),
    })),
  );
  if (still) return null;
  return (
    <View pointerEvents="none" style={styles.rain}>
      {pieces.map((p, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            top: -40,
            left: p.left * width,
            animationName: {
              from: { transform: [{ translateY: 0 }, { translateX: 0 }, { rotate: '0deg' }] },
              to: { transform: [{ translateY: height + 80 }, { translateX: p.drift }, { rotate: `${p.turns}deg` }] },
            },
            animationDuration: p.duration,
            animationDelay: p.delay,
            animationTimingFunction: 'ease-in',
            animationFillMode: 'both',
          }}>
          <Svg width={p.size} height={p.size * 0.62} viewBox="-30 -172 60 37">
            <Path d={SEGMENT} fill={p.color} />
          </Svg>
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ rain: { position: 'absolute', inset: 0, overflow: 'hidden' } });
