import { StyleSheet, Text as NativeText, type TextProps as NativeTextProps } from 'react-native';

import type { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type TextProps = NativeTextProps & {
  variant?: keyof typeof styles;
  color?: ThemeColor;
};

export function Text({ variant = 'body', color, style, ...rest }: TextProps) {
  const theme = useTheme();
  const fallback = variant === 'caption' ? 'textSecondary' : 'text';
  return <NativeText style={[styles[variant], { color: theme[color ?? fallback] }, style]} {...rest} />;
}

const styles = StyleSheet.create({
  display: { fontSize: 72, lineHeight: 80, fontWeight: '700', fontVariant: ['tabular-nums'] },
  title: { fontSize: 30, lineHeight: 36, fontWeight: '700' },
  heading: { fontSize: 19, lineHeight: 25, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 23 },
  strong: { fontSize: 16, lineHeight: 23, fontWeight: '600' },
  stat: { fontSize: 26, lineHeight: 32, fontWeight: '700', fontVariant: ['tabular-nums'] },
  caption: { fontSize: 14, lineHeight: 19 },
});
