import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { haptics } from '@/components/effects/haptics';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useDuration } from '@/hooks/use-duration';
import { useTheme } from '@/hooks/use-theme';

import { Text } from './text';

type Props<T> = {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

/** Choix unique entre quelques options courtes. Le curseur glisse d'une option à l'autre. */
export function Segmented<T extends string | number>({ label, options, value, onChange }: Props<T>) {
  const theme = useTheme();
  const duration = useDuration();
  const index = options.findIndex((o) => o.value === value);
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={[styles.group, { backgroundColor: theme.surfacePressed }]}>
      <View style={styles.track}>
        <Animated.View
          style={[
            styles.thumb,
            {
              width: `${100 / options.length}%`,
              left: `${(Math.max(0, index) * 100) / options.length}%`,
              opacity: index < 0 ? 0 : 1,
              backgroundColor: theme.text,
              transitionProperty: ['left', 'opacity'],
              transitionDuration: duration(220),
              transitionTimingFunction: 'ease-out',
            },
          ]}
        />
        {options.map((option, i) => (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: i === index }}
            onPress={() => {
              haptics.press();
              onChange(option.value);
            }}
            style={styles.option}>
            <Text
              variant="caption"
              numberOfLines={1}
              // Avec une grande taille de texte, un mot plus petit reste lisible. Un mot coupé, non.
              adjustsFontSizeToFit
              color={i === index ? 'surface' : 'text'}
              style={styles.label}>
              {option.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { borderRadius: Radius.md, padding: Spacing.xs },
  track: { flexDirection: 'row' },
  thumb: { position: 'absolute', top: 0, bottom: 0, borderRadius: Radius.sm },
  option: { flex: 1, minHeight: 42, paddingHorizontal: 2, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: Fonts.strong },
});
