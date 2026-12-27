import { StyleSheet } from 'react-native';

import { Board, Radius } from '@/constants/theme';
import { useCompact } from '@/hooks/use-compact';
import { useTheme } from '@/hooks/use-theme';

import { Text } from './text';
import { Touch } from './touch';

type Props = {
  label: string;
  onPress: () => void;
  size?: 'normal' | 'large';
  /** Couleurs de la zone sur la cible. */
  colors?: { fill: string; ink: string };
  /** Action secondaire, sans fond. */
  quiet?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  onPressIn?: () => void;
  onLongPress?: () => void;
};

/** Hauteur d'une touche normale, réduite sur un écran bas. */
export function useKeyHeight(): number {
  return useCompact() ? 44 : 52;
}

/** Touche de saisie. Se partage la largeur avec ses voisines. */
export function Key({
  label,
  onPress,
  size = 'normal',
  colors,
  quiet,
  disabled,
  accessibilityLabel,
  accessibilityHint,
  onPressIn,
  onLongPress,
}: Props) {
  const theme = useTheme();
  const keyHeight = useKeyHeight();
  const largeHeight = useCompact() ? 64 : 84;
  const large = size === 'large';
  const height = large ? largeHeight : keyHeight;
  const fill = quiet ? 'transparent' : (colors?.fill ?? theme.surface);
  const colored = fill === Board.black ? theme.edge : fill;
  return (
    <Touch
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      disabled={disabled}
      onPress={onPress}
      onPressIn={onPressIn}
      onLongPress={onLongPress}
      pressedScale={0.9}
      style={[
        styles.key,
        { height, backgroundColor: fill, borderColor: quiet || !colors ? theme.border : colored },
        disabled && styles.disabled,
      ]}>
      <Text
        variant={large ? 'title' : 'heading'}
        color={quiet ? 'textSecondary' : 'text'}
        style={!quiet && colors && { color: colors.ink }}>
        {label}
      </Text>
    </Touch>
  );
}

const styles = StyleSheet.create({
  key: { flex: 1, borderRadius: Radius.sm, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.35 },
});
