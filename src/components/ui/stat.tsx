import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';

import { Text } from './text';

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text variant="stat">{value}</Text>
      <Text variant="caption">{label}</Text>
    </View>
  );
}

export function StatRow({ stats }: { stats: { label: string; value: string }[] }) {
  return (
    <View style={styles.row}>
      {stats.map((s) => (
        <Stat key={s.label} {...s} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.lg },
  stat: { flex: 1 },
});
