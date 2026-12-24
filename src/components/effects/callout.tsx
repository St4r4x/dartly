import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { css, useReducedMotion } from 'react-native-reanimated';

import { Wedges } from '@/components/board/wedges';
import { Text } from '@/components/ui/text';
import { Fonts, type Tone, Tones } from '@/constants/theme';
import { ToneContext } from '@/hooks/use-theme';

export type CalloutContent = { title: string; subtitle: string; tone: Tone };
type Shown = CalloutContent & { id: number };

const DURATION_MS = 1300;

/** Grande annonce qui passe par-dessus l'écran, sans bloquer la saisie. */
export function useCallout(): { callout: Shown | null; show: (content: CalloutContent) => void } {
  const [callout, setCallout] = useState<Shown | null>(null);
  useEffect(() => {
    if (!callout) return;
    const timer = setTimeout(() => setCallout(null), DURATION_MS);
    return () => clearTimeout(timer);
  }, [callout]);
  return { callout, show: (content) => setCallout((last) => ({ ...content, id: (last?.id ?? 0) + 1 })) };
}

export function Callout({ callout }: { callout: Shown | null }) {
  const still = useReducedMotion();
  const { width, height } = useWindowDimensions();
  if (!callout) return null;
  const theme = Tones[callout.tone];
  const size = Math.hypot(width, height);

  return (
    <ToneContext value={theme}>
      <Animated.View
        key={callout.id}
        pointerEvents="none"
        accessibilityLiveRegion="assertive"
        style={[styles.screen, { backgroundColor: theme.background }]}>
        <Animated.View style={[styles.wedges, { width: size, height: size }, !still && styles.spin]}>
          <Wedges size={size} color={theme.surface} />
        </Animated.View>
        <Animated.View style={[styles.words, !still && styles.stamp]}>
          <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit>
            {callout.title}
          </Text>
          <Text variant="heading" style={styles.subtitle}>
            {callout.subtitle}
          </Text>
        </Animated.View>
      </Animated.View>
    </ToneContext>
  );
}

const styles = css.create({
  screen: {
    ...StyleSheet.flatten(StyleSheet.absoluteFill),
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    animationName: { from: { opacity: 0 }, '8%': { opacity: 1 }, '80%': { opacity: 1 }, to: { opacity: 0 } },
    animationDuration: DURATION_MS,
    animationFillMode: 'both',
  },
  wedges: { position: 'absolute' },
  spin: {
    animationName: {
      from: { transform: [{ rotate: '-50deg' }, { scale: 0.3 }] },
      to: { transform: [{ rotate: '9deg' }, { scale: 1.1 }] },
    },
    animationDuration: DURATION_MS,
    animationTimingFunction: 'ease-out',
    animationFillMode: 'both',
  },
  words: { alignItems: 'center', paddingHorizontal: 16 },
  stamp: {
    animationName: {
      from: { transform: [{ scale: 2.6 }, { rotate: '6deg' }] },
      '55%': { transform: [{ scale: 0.92 }, { rotate: '-7deg' }] },
      to: { transform: [{ scale: 1 }, { rotate: '-5deg' }] },
    },
    animationDuration: 420,
    animationTimingFunction: 'ease-out',
    animationFillMode: 'both',
  },
  title: { fontFamily: Fonts.display, fontSize: 190, lineHeight: 194 },
  subtitle: { textAlign: 'center' },
});
