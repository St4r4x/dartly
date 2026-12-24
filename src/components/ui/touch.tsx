import { useState } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { haptics } from '@/components/effects/haptics';
import { useDuration } from '@/hooks/use-duration';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  /** Taille quand le doigt appuie. */
  pressedScale?: number;
  silent?: boolean;
};

/** Zone cliquable qui s'enfonce sous le doigt, avec une légère vibration. */
export function Touch({ style, pressedScale = 0.96, silent, onPressIn, onPressOut, ...rest }: Props) {
  const duration = useDuration();
  const [pressed, setPressed] = useState(false);
  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(e) => {
        setPressed(true);
        if (!silent) haptics.press();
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
