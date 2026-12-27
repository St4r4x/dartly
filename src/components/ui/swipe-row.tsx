import { type ReactNode, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Swipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, {
  interpolate,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { haptics } from '@/components/effects/haptics';
import { SCROLLS } from '@/constants/scrolls';
import { Board, Radius, Spacing } from '@/constants/theme';

import { Glyph, type GlyphName } from './glyph';
import { Text } from './text';
import { Touch } from './touch';

export type SwipeAction = {
  label: string;
  icon: GlyphName;
  /** Rouge pour ce qui retire la ligne, vert sinon. */
  tone: 'red' | 'green';
  /** Vrai si la ligne disparaît : elle se referme avant. */
  removes?: boolean;
  onPress: () => void | Promise<void>;
};

const ACTION_WIDTH = 96;
/** Glisser jusque-là fait l'action sans avoir à toucher le bouton. */
const FULL_SWIPE = 200;
const COLLAPSE_MS = 180;

/** Une seule ligne ouverte à la fois, comme dans une boîte mail. */
let openRow: SwipeableMethods | null = null;

/** Ligne de carte qui glisse vers la gauche pour montrer une action. */
export function SwipeRow({ action, children }: { action: SwipeAction; children: ReactNode }) {
  const row = useRef<SwipeableMethods>(null);
  const armed = useRef(false);
  const height = useSharedValue(0);
  /** De 0, en place, à 1, refermée. */
  const collapse = useSharedValue(0);

  const collapsing = useAnimatedStyle(() =>
    collapse.get() === 0
      ? {}
      : {
          height: height.get() * (1 - collapse.get()),
          marginBottom: -Spacing.md * collapse.get(),
          opacity: 1 - collapse.get(),
          overflow: 'hidden',
        },
  );

  const run = () => {
    if (!action.removes) {
      row.current?.close();
      void action.onPress();
      return;
    }
    const reopen = () => collapse.set(0);
    const remove = () => void Promise.resolve(action.onPress()).then(reopen, reopen);
    collapse.set(withTiming(1, { duration: COLLAPSE_MS }, () => scheduleOnRN(remove)));
  };

  return (
    <Animated.View
      {...SCROLLS}
      onLayout={(e) => collapse.get() === 0 && height.set(e.nativeEvent.layout.height)}
      style={collapsing}>
      <Swipeable
        ref={row}
        containerStyle={styles.container}
        childrenContainerStyle={styles.content}
        renderRightActions={(_, translation) => (
          <Action action={action} translation={translation} onPress={run} onArmed={(value) => (armed.current = value)} />
        )}
        onSwipeableOpenStartDrag={() => {
          if (openRow !== row.current) openRow?.close();
          openRow = row.current;
        }}
        onSwipeableWillOpen={() => armed.current && run()}>
        {children}
      </Swipeable>
    </Animated.View>
  );
}

type ActionProps = {
  action: SwipeAction;
  translation: SharedValue<number>;
  onPress: () => void;
  onArmed: (armed: boolean) => void;
};

/** Bouton qui suit le bord de la ligne et s'étire quand on glisse plus loin. */
function Action({ action, translation, onPress, onArmed }: ActionProps) {
  const color = action.tone === 'red' ? Board.red : Board.green;
  const arm = (armed: boolean) => {
    if (armed) haptics.hit();
    onArmed(armed);
  };
  useAnimatedReaction(
    () => translation.get() < -FULL_SWIPE,
    (now, before) => {
      if (before !== null && now !== before) scheduleOnRN(arm, now);
    },
  );
  const follow = useAnimatedStyle(() => ({
    width: Math.max(ACTION_WIDTH, -translation.get()),
    transform: [{ translateX: Math.max(0, ACTION_WIDTH + translation.get()) }],
  }));
  const grow = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(translation.get(), [-FULL_SWIPE, -FULL_SWIPE + 24], [1.15, 1], 'clamp') }],
  }));
  return (
    // Caché aux lecteurs d'écran, qui trouvent l'action dans le menu de la ligne et dans sa fiche.
    <View
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      style={styles.slot}>
      <Animated.View style={[styles.action, follow]}>
        <Touch
          focusable={false}
          onPress={onPress}
          style={[styles.button, { backgroundColor: color }]}>
          <Animated.View style={[styles.face, grow]}>
            <Glyph name={action.icon} color="#FFFFFF" size={22} />
            <Text variant="caption" numberOfLines={1} style={styles.label}>
              {action.label}
            </Text>
          </Animated.View>
        </Touch>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  // La ligne glisse jusqu'aux bords de la carte.
  container: { marginHorizontal: -Spacing.lg },
  content: { paddingHorizontal: Spacing.lg },
  slot: { width: ACTION_WIDTH },
  action: { position: 'absolute', top: 0, bottom: 0, right: 0, paddingLeft: Spacing.sm, paddingRight: Spacing.md },
  button: { flex: 1, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center' },
  face: { alignItems: 'center' },
  label: { color: '#FFFFFF' },
});
