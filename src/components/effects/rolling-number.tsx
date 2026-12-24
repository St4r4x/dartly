import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Fonts } from '@/constants/theme';
import { useDuration } from '@/hooks/use-duration';

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

/** Nombre dont chaque chiffre défile comme un compteur. Le texte lu à voix haute vient du parent. */
export function RollingNumber({ value, size, color }: { value: number; size: number; color: string }) {
  const duration = useDuration();
  const digits = String(value).split('');
  const height = Math.round(size * 1.06);
  return (
    <View aria-hidden importantForAccessibility="no-hide-descendants" style={[styles.row, { height }]}>
      {digits.map((digit, i) => (
        <Animated.View
          // Compté depuis les unités : passer de 501 à 99 garde les bonnes colonnes.
          key={digits.length - i}
          style={{
            transform: [{ translateY: -Number(digit) * height }],
            transitionProperty: 'transform',
            transitionDuration: duration(380 + i * 70),
            transitionTimingFunction: 'ease-out',
          }}>
          {DIGITS.map((d) => (
            <Animated.Text
              key={d}
              allowFontScaling={false}
              style={[styles.digit, { fontSize: size, lineHeight: height, height, color }]}>
              {d}
            </Animated.Text>
          ))}
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', overflow: 'hidden' },
  digit: { fontFamily: Fonts.display, fontVariant: ['tabular-nums'], includeFontPadding: false, textAlign: 'center' },
});
