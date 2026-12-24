import { StyleSheet, Text as NativeText, type TextProps as NativeTextProps } from 'react-native';

import { Fonts, type ThemeColor } from '@/constants/theme';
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
  display: { fontFamily: Fonts.display, fontSize: 84, lineHeight: 88, fontVariant: ['tabular-nums'] },
  title: { fontFamily: Fonts.display, fontSize: 42, lineHeight: 46 },
  heading: { fontFamily: Fonts.display, fontSize: 26, lineHeight: 30 },
  stat: { fontFamily: Fonts.display, fontSize: 36, lineHeight: 40, fontVariant: ['tabular-nums'] },
  body: { fontFamily: Fonts.body, fontSize: 16, lineHeight: 23 },
  strong: { fontFamily: Fonts.strong, fontSize: 16, lineHeight: 23 },
  caption: { fontFamily: Fonts.body, fontSize: 14, lineHeight: 19 },
});
