import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

/** Avancement de 0 à 1. */
export function ProgressBar({ ratio, label }: { ratio: number; label: string }) {
  const theme = useTheme();
  const percent = Math.round(ratio * 100);
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      style={[styles.track, { backgroundColor: theme.surfacePressed }]}>
      <View style={[styles.fill, { width: `${percent}%`, backgroundColor: theme.accent }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 10, borderRadius: 5, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 5 },
});
