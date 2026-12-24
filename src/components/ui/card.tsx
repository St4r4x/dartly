import { StyleSheet, View, type ViewProps } from 'react-native';

import { Radius, Spacing, type ThemeColor, type Tone } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Toned } from './toned';

type Props = ViewProps & { background?: ThemeColor; tone?: Tone };

export function Card({ background = 'surface', tone, style, ...rest }: Props) {
  const theme = useTheme();
  if (tone) return <Toned tone={tone} style={[styles.card, style]} {...rest} />;
  return <View style={[styles.card, { backgroundColor: theme[background] }, style]} {...rest} />;
}

const styles = StyleSheet.create({
  card: { borderRadius: Radius.lg, padding: Spacing.lg, gap: Spacing.md, overflow: 'hidden' },
});
