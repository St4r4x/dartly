import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { css, useReducedMotion } from 'react-native-reanimated';

import { Fonts } from '@/constants/theme';

import { haptics } from './effects/haptics';
import { Text } from './ui';

/** Gros titre d'un écran de fin, tamponné à l'arrivée. */
export function ResultHero({ title, subtitle, value }: { title: string; subtitle?: string; value?: string }) {
  const still = useReducedMotion();
  useEffect(() => haptics.success(), []);
  return (
    <Animated.View style={[styles.hero, !still && stamp.in]}>
      {value !== undefined && <Text style={styles.value}>{value}</Text>}
      <Text variant="title" style={styles.centered}>
        {title}
      </Text>
      {subtitle && (
        <Text color="textSecondary" style={styles.centered}>
          {subtitle}
        </Text>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: 6, paddingVertical: 24 },
  value: { fontFamily: Fonts.display, fontSize: 132, lineHeight: 136 },
  centered: { textAlign: 'center' },
});

const stamp = css.create({
  in: {
    animationName: {
      from: { opacity: 0, transform: [{ scale: 1.8 }] },
      '60%': { opacity: 1, transform: [{ scale: 0.95 }] },
      to: { opacity: 1, transform: [{ scale: 1 }] },
    },
    animationDuration: 420,
    animationTimingFunction: 'ease-out',
  },
});
