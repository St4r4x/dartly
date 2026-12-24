import { StyleSheet, View } from 'react-native';

import { Board, Spacing } from '@/constants/theme';
import { type Dart, dartLabel } from '@/domain/darts/scoring';

import { zoneColors } from './board/geometry';
import { Text } from './ui';

/** Fléchettes à lancer pour finir, dans l'ordre. */
export function CheckoutPath({ darts }: { darts: readonly Dart[] }) {
  return (
    <View accessible accessibilityLabel={`Pour finir : ${darts.map(dartLabel).join(', ')}`} style={styles.path}>
      {darts.map((dart, i) => (
        <View key={i} style={[styles.dart, { backgroundColor: zoneColors(dart).fill }]}>
          <Text variant="heading" style={{ color: zoneColors(dart).ink }}>
            {dartLabel(dart)}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  path: { flexDirection: 'row', gap: Spacing.xs },
  dart: {
    minWidth: 48,
    height: 38,
    paddingHorizontal: Spacing.sm,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Board.yellow,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
