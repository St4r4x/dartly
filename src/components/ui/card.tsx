import { StyleSheet, View, type ViewProps } from 'react-native';

import { Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function Card({ background = 'surface', style, ...rest }: ViewProps & { background?: ThemeColor }) {
  const theme = useTheme();
  return <View style={[styles.card, { backgroundColor: theme[background] }, style]} {...rest} />;
}

const styles = StyleSheet.create({
  card: { borderRadius: Radius.lg, padding: Spacing.lg, gap: Spacing.md },
});
