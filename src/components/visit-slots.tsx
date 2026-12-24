import { StyleSheet, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { type Dart, dartLabel } from '@/domain/darts/scoring';
import { useTheme } from '@/hooks/use-theme';

import { Text } from './ui';

/** Les trois fléchettes de la volée en cours. La prochaine à lancer est encadrée. */
export function VisitSlots({ darts }: { darts: readonly Dart[] }) {
  const theme = useTheme();
  return (
    <View style={styles.visit}>
      {[0, 1, 2].map((i) => (
        <View
          key={i}
          style={[
            styles.slot,
            { backgroundColor: theme.surface, borderColor: i === darts.length ? theme.accent : theme.surface },
          ]}>
          <Text variant="heading" color={darts[i] ? 'text' : 'textSecondary'}>
            {darts[i] ? dartLabel(darts[i]) : '–'}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  visit: { flexDirection: 'row', gap: Spacing.sm },
  slot: { flex: 1, height: 52, borderRadius: Radius.md, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
