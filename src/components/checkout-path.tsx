import { StyleSheet, View } from 'react-native';

import { Board, Spacing } from '@/constants/theme';
import { type Dart, dartLabel } from '@/domain/darts/scoring';
import { useTexts } from '@/hooks/use-language';
import { useTheme } from '@/hooks/use-theme';

import { zoneColors } from './board/geometry';
import { Text } from './ui';

type Props = {
  darts: readonly Dart[];
  /** Chemin proposé par le joueur : sans le jaune, réservé à ce qu'il faut viser. */
  answer?: boolean;
};

/** Fléchettes à lancer pour finir, dans l'ordre. */
export function CheckoutPath({ darts, answer }: Props) {
  const { checkouts } = useTexts();
  const theme = useTheme();
  const label = checkouts.path(answer ? checkouts.yourAnswer : checkouts.toFinish, darts.map(dartLabel).join(', '));
  return (
    <View accessible accessibilityLabel={label} style={styles.path}>
      {darts.map((dart, i) => (
        <View
          key={i}
          style={[
            styles.dart,
            { backgroundColor: zoneColors(dart).fill, borderColor: answer ? theme.border : Board.yellow },
          ]}>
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
    alignItems: 'center',
    justifyContent: 'center',
  },
});
