import { StyleSheet, View } from 'react-native';
import Animated, { css, useReducedMotion } from 'react-native-reanimated';

import { Board, Radius, Spacing } from '@/constants/theme';
import { type Dart, dartScore } from '@/domain/darts/scoring';
import { useTexts } from '@/hooks/use-language';
import { useTheme } from '@/hooks/use-theme';

import { DartDrawing } from './board/dart';
import { zoneColors } from './board/geometry';
import { Text } from './ui';

type Props = {
  darts: readonly Dart[];
  /** Volée d'avant, montrée en retrait tant que la nouvelle n'a pas commencé. */
  previous?: readonly Dart[];
  /** Affiche le total des points à droite. */
  total?: boolean;
};

/** Les trois fléchettes de la volée, aux couleurs des zones touchées. La prochaine à lancer est encadrée. */
export function VisitSlots({ darts, previous = [], total }: Props) {
  const t = useTexts();
  const theme = useTheme();
  const still = useReducedMotion();
  const past = darts.length === 0;
  const shown = past ? previous : darts;

  return (
    <View style={styles.visit}>
      {[0, 1, 2].map((i) => {
        const dart = shown[i];
        const next = i === darts.length;
        return (
          <View key={i} style={[styles.slot, { backgroundColor: theme.surface }]}>
            {dart ? (
              <Animated.View
                key={past ? 'past' : 'now'}
                accessible
                accessibilityLabel={past ? t.x01.lastVisitDart(t.dart(dart)) : t.dart(dart)}
                style={[
                  styles.fill,
                  { backgroundColor: zoneColors(dart).fill, borderColor: theme.border, opacity: past ? 0.4 : 1 },
                  !past && !still && styles.land,
                ]}>
                <Text variant="heading" style={{ color: zoneColors(dart).ink }}>
                  {t.dart(dart)}
                </Text>
              </Animated.View>
            ) : (
              <View style={styles.waiting}>
                <DartDrawing size={26} />
              </View>
            )}
            {next && <Animated.View style={[styles.next, !still && styles.pulse]} />}
          </View>
        );
      })}
      {total && (
        <Text variant="stat" color={past ? 'textSecondary' : 'text'} style={styles.total}>
          {shown.reduce((n, d) => n + dartScore(d), 0)}
        </Text>
      )}
    </View>
  );
}

const styles = {
  ...StyleSheet.create({
    visit: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
    slot: { flex: 1, height: 48, borderRadius: Radius.sm },
    waiting: { flex: 1, alignItems: 'center', justifyContent: 'center', opacity: 0.35 },
    total: { minWidth: 56, textAlign: 'right' },
  }),
  ...css.create({
    fill: { flex: 1, borderRadius: Radius.sm, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
    land: {
      animationName: {
        from: { opacity: 0, transform: [{ scale: 1.7 }] },
        '60%': { opacity: 1, transform: [{ scale: 0.92 }] },
        to: { opacity: 1, transform: [{ scale: 1 }] },
      },
      animationDuration: 240,
      animationTimingFunction: 'ease-out',
    },
    next: { position: 'absolute', inset: 0, borderRadius: Radius.sm, borderWidth: 2.5, borderColor: Board.yellow },
    pulse: {
      animationName: { from: { opacity: 1 }, '50%': { opacity: 0.35 }, to: { opacity: 1 } },
      animationDuration: 1400,
      // Quelques battements suffisent : l'écran reste allumé toute la partie, autant ménager la batterie.
      animationIterationCount: 3,
      animationTimingFunction: 'ease-in-out',
    },
  }),
};
