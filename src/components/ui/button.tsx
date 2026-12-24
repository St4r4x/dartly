import { type PressableProps, StyleSheet } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Text } from './text';
import { Touch } from './touch';

type Props = Omit<PressableProps, 'children' | 'style'> & {
  title: string;
  /** `primary` : la prochaine chose à faire, une seule par écran. */
  kind?: 'primary' | 'secondary' | 'plain';
};

export function Button({ title, kind = 'primary', disabled, ...rest }: Props) {
  const theme = useTheme();
  return (
    <Touch
      // En premier : un `Link asChild` parent transmet ses propres props.
      {...rest}
      accessibilityRole="button"
      disabled={disabled}
      style={StyleSheet.flatten([
        styles.button,
        kind === 'primary' && { backgroundColor: theme.primary },
        kind === 'secondary' && { borderWidth: 2, borderColor: theme.border },
        kind === 'plain' && styles.plain,
        disabled && styles.disabled,
      ])}>
      <Text
        variant={kind === 'primary' ? 'heading' : 'strong'}
        color={{ primary: 'onPrimary', secondary: 'text', plain: 'accent' }[kind] as 'onPrimary' | 'text' | 'accent'}
        style={styles.label}>
        {title}
      </Text>
    </Touch>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 56,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plain: { minHeight: 48 },
  disabled: { opacity: 0.45 },
  label: { textAlign: 'center' },
});
