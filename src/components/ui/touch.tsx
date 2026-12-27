import { useState } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { haptics } from '@/components/effects/haptics';
import { useDuration } from '@/hooks/use-duration';
import { ignoreNextClick } from '@/services/next-click';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Un peu plus court que le réglage de React Native, pour une fiche qui s'ouvre sans attendre. */
const LONG_PRESS_MS = 380;

type Props = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  /** Taille quand le doigt appuie. */
  pressedScale?: number;
};

/** Zone cliquable qui s'enfonce sous le doigt, avec une légère vibration. */
export function Touch({ style, pressedScale = 0.96, onPressIn, onPressOut, onLongPress, ...rest }: Props) {
  const duration = useDuration();
  const [pressed, setPressed] = useState(false);
  return (
    <AnimatedPressable
      delayLongPress={LONG_PRESS_MS}
      {...rest}
      onLongPress={
        onLongPress &&
        ((e) => {
          haptics.hit();
          ignoreNextClick();
          onLongPress(e);
        })
      }
      onPressIn={(e) => {
        setPressed(true);
        haptics.press();
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setPressed(false);
        onPressOut?.(e);
      }}
      style={[
        style,
        {
          transform: [{ scale: pressed ? pressedScale : 1 }],
          transitionProperty: 'transform',
          transitionDuration: duration(pressed ? 60 : 180),
          transitionTimingFunction: 'ease-out',
        },
      ]}
    />
  );
}
