import type { ReactNode } from 'react';
import Animated, { css, useReducedMotion } from 'react-native-reanimated';

/** Fait monter son contenu en place à l'ouverture de l'écran. `order` décale les blocs successifs. */
export function Appear({ order = 0, children }: { order?: number; children: ReactNode }) {
  const still = useReducedMotion();
  return <Animated.View style={!still && [styles.rise, { animationDelay: order * 70 }]}>{children}</Animated.View>;
}

const styles = css.create({
  rise: {
    animationName: {
      from: { opacity: 0, transform: [{ translateY: 26 }] },
      to: { opacity: 1, transform: [{ translateY: 0 }] },
    },
    animationDuration: 380,
    animationTimingFunction: 'ease-out',
    animationFillMode: 'both',
  },
});
