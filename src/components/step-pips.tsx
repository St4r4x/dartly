import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import type { Step } from '@/domain/darts/drills';
import { useTexts } from '@/hooks/use-language';
import { useTheme } from '@/hooks/use-theme';

/** Palier d'un exercice : une à trois barres, et son nom. */
export function StepPips({ step }: { step: Step }) {
  const { steps } = useTexts();
  const theme = useTheme();
  return (
    <View style={styles.column}>
      <View style={styles.pips}>
        {[1, 2, 3].map((n) => (
          <View key={n} style={[styles.pip, { height: 6 + n * 4, backgroundColor: n <= step ? theme.text : theme.border }]} />
        ))}
      </View>
      <Text variant="caption">{steps[step]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  column: { alignItems: 'flex-end', gap: 2 },
  pips: { flexDirection: 'row', alignItems: 'flex-end', gap: 3 },
  pip: { width: 6, borderRadius: 2 },
});
