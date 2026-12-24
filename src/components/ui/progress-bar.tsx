import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { useDuration } from '@/hooks/use-duration';
import { useTheme } from '@/hooks/use-theme';

/** Avancement de 0 à 1. */
export function ProgressBar({ ratio, label }: { ratio: number; label: string }) {
  const theme = useTheme();
  const duration = useDuration();
  const percent = Math.round(Math.min(1, Math.max(0, ratio)) * 100);
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      style={[styles.track, { backgroundColor: theme.surfacePressed }]}>
      <Animated.View
        style={[
          styles.fill,
          {
            width: `${percent}%`,
            backgroundColor: theme.primary,
            transitionProperty: 'width',
            transitionDuration: duration(350),
            transitionTimingFunction: 'ease-out',
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 10, borderRadius: 5, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 5 },
});
