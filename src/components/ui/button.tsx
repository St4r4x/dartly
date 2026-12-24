import { Pressable, type PressableProps, StyleSheet } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Text } from './text';

type Props = Omit<PressableProps, 'children' | 'style'> & {
  title: string;
  kind?: 'primary' | 'secondary' | 'plain';
};

export function Button({ title, kind = 'primary', disabled, ...rest }: Props) {
  const theme = useTheme();
  const background = { primary: theme.accent, secondary: theme.surface, plain: 'transparent' }[kind];
  const pressedBackground = {
    primary: theme.accentPressed,
    secondary: theme.surfacePressed,
    plain: theme.surfacePressed,
  }[kind];

  return (
    <Pressable
      // En premier : un `Link asChild` parent transmet son propre style.
      {...rest}
      accessibilityRole="button"
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: pressed ? pressedBackground : background },
        kind === 'secondary' && { borderWidth: 1, borderColor: theme.border },
        disabled && styles.disabled,
      ]}>
      <Text variant="strong" color={kind === 'primary' ? 'onAccent' : 'accent'} style={styles.label}>
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 50,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.5 },
  label: { textAlign: 'center' },
});
