import { type ReactNode, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { Board } from '@/constants/theme';
import { BOARD_ORDER } from '@/domain/darts/scoring';
import { useTheme } from '@/hooks/use-theme';

import { sector } from './geometry';

const SEGMENTS = BOARD_ORDER.length;
const OUTER = BOARD_ORDER.map((_, i) => sector(i, 74, 98));
const INNER = BOARD_ORDER.map((_, i) => sector(i, 66, 70));

/** Avancement de 0 à 1 sur l'anneau des doubles : ses vingt segments s'allument un par un. */
export function GoalRing({ ratio, size, children }: { ratio: number; size: number; children: ReactNode }) {
  const theme = useTheme();
  const lit = useStepped(Math.floor(ratio * SEGMENTS + 1e-6), 45);

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="-100 -100 200 200">
        {OUTER.map((d, i) => (
          <Path key={i} d={d} fill={i < lit ? Board.yellow : theme.surfacePressed} stroke={theme.background} strokeWidth={2.5} />
        ))}
        {INNER.map((d, i) => (
          <Path key={i} d={d} fill={i < lit ? Board.yellow : theme.surfacePressed} stroke={theme.background} strokeWidth={2} />
        ))}
      </Svg>
      <View style={styles.center}>{children}</View>
    </View>
  );
}

/** Rejoint `target` par pas de 1. */
function useStepped(target: number, stepMs: number): number {
  const still = useReducedMotion();
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (still || value === target) return;
    const timer = setTimeout(() => setValue(value + Math.sign(target - value)), stepMs);
    return () => clearTimeout(timer);
  }, [still, value, target, stepMs]);
  return still ? target : value;
}

const styles = StyleSheet.create({
  center: { position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' },
});
