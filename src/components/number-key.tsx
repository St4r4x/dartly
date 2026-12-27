import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { css, useReducedMotion } from 'react-native-reanimated';

import { Board, Radius } from '@/constants/theme';
import { type Dart, dartLabel, isValidDart, type Multiplier } from '@/domain/darts/scoring';
import { useTexts } from '@/hooks/use-language';
import { useScrollLock } from '@/hooks/use-scroll-lock';
import { ignoreNextClick } from '@/services/next-click';

import { zoneColors } from './board/geometry';
import { haptics } from './effects/haptics';
import { Key, Text } from './ui';

/** Temps d'appui avant que la bulle s'ouvre. Un appui normal est plus court. */
const HOLD_MS = 260;
/** Chemin du doigt entre deux choix de la bulle. */
const STEP = 40;
/** S'écarter autant sur le côté annule. */
const CANCEL = 90;

type Props = {
  segment: number;
  multiplier: Multiplier;
  disabled?: boolean;
  quiet?: boolean;
  onDart: (dart: Dart) => void;
};

/**
 * Touche d'un numéro. Un appui note la fléchette avec le multiplicateur choisi.
 * Doigt maintenu, une bulle s'ouvre : on monte vers le double puis le triple, et on lâche.
 */
export function NumberKey({ segment, multiplier, disabled, quiet, onDart }: Props) {
  const t = useTexts();
  const still = useReducedMotion();
  /** Choix de la bulle, null si le doigt s'est écarté, undefined si elle est fermée. */
  const [choice, setChoice] = useState<Multiplier | null>();
  const { area, lock } = useScrollLock();
  const latest = useRef<Multiplier | null>(null);
  /** Où le doigt s'est posé. `translationY` part du premier mouvement reçu après l'appui long, parfois déjà loin. */
  const from = useRef({ x: 0, y: 0 });

  const choices = ([3, 2, 1] as const).filter((m) => isValidDart({ segment, multiplier: m }));
  const highest = choices[0];
  const follow = ({ absoluteX, absoluteY }: { absoluteX: number; absoluteY: number }) => {
    const climbed = multiplier + Math.round((from.current.y - absoluteY) / STEP);
    const next = Math.abs(absoluteX - from.current.x) > CANCEL ? null : (Math.min(highest, Math.max(1, climbed)) as Multiplier);
    if (next === latest.current) return;
    latest.current = next;
    if (next !== null) haptics.press();
    setChoice(next);
  };

  const hold = usePanGesture({
    runOnJS: true,
    enabled: !disabled,
    activateAfterLongPress: HOLD_MS,
    onActivate: (e) => {
      // Le clic du doigt qui se lève noterait une deuxième fléchette.
      ignoreNextClick();
      lock(true);
      from.current = { x: e.absoluteX, y: e.absoluteY };
      latest.current = multiplier;
      haptics.hit();
      setChoice(multiplier);
    },
    onUpdate: follow,
    onDeactivate: (e) => {
      if (e.canceled) return;
      // Un doigt rapide se lève parfois plus loin que sa dernière position connue.
      follow(e);
      if (latest.current !== null) onDart({ segment, multiplier: latest.current });
    },
    onFinalize: () => {
      lock(false);
      setChoice(undefined);
    },
  });

  return (
    <View {...area} style={styles.place}>
      <GestureDetector gesture={hold}>
        <View collapsable={false} style={styles.place}>
          <Key
            label={dartLabel({ segment, multiplier })}
            accessibilityHint={t.gestures.holdHint}
            colors={zoneColors({ segment, multiplier })}
            disabled={disabled}
            quiet={quiet}
            onPress={() => onDart({ segment, multiplier })}
          />
          {choice !== undefined && (
            <Animated.View pointerEvents="none" style={[styles.bubble, !still && motion.open]}>
              {choices.map((m) => {
                const { fill, ink } = zoneColors({ segment, multiplier: m });
                return (
                  <View
                    key={m}
                    style={[styles.choice, { backgroundColor: fill }, m === choice ? styles.chosen : styles.other]}>
                    <Text variant="heading" style={{ color: ink }}>
                      {dartLabel({ segment, multiplier: m })}
                    </Text>
                  </View>
                );
              })}
            </Animated.View>
          )}
        </View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  place: { flex: 1 },
  bubble: {
    position: 'absolute',
    bottom: '100%',
    left: '50%',
    width: 84,
    marginLeft: -42,
    marginBottom: 10,
    padding: 5,
    gap: 4,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#4F5A5F',
    backgroundColor: '#272D30',
  },
  choice: { height: 44, borderRadius: Radius.sm, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  chosen: { borderColor: Board.yellow },
  other: { borderColor: 'transparent', opacity: 0.6 },
});

const motion = css.create({
  open: {
    animationName: {
      from: { opacity: 0, transform: [{ translateY: 14 }, { scale: 0.85 }] },
      to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
    },
    animationDuration: 130,
    animationTimingFunction: 'ease-out',
  },
});
