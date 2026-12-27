import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';

import { Text } from './text';
import { Touch } from './touch';

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text variant="stat">{value}</Text>
      <Text variant="caption">{label}</Text>
    </View>
  );
}

type StatProps = {
  label: string;
  value: string;
  /** Explique le chiffre, au toucher ou en appui long. */
  onPress?: () => void;
};

export function StatRow({ stats }: { stats: StatProps[] }) {
  return (
    <View style={styles.row}>
      {stats.map(({ onPress, ...stat }) =>
        onPress ? (
          <Touch
            key={stat.label}
            accessibilityRole="button"
            onPress={onPress}
            onLongPress={onPress}
            style={styles.stat}>
            <Stat {...stat} />
          </Touch>
        ) : (
          <Stat key={stat.label} {...stat} />
        ),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.lg },
  stat: { flex: 1 },
});
