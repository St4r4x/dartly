import { Pressable, StyleSheet } from 'react-native';

import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Text } from './text';

type Props = {
  label: string;
  onPress: () => void;
  size?: 'normal' | 'large';
  /** Action secondaire, sans fond. */
  quiet?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
};

/** Touche de saisie. Se partage la largeur avec ses voisines. */
export function Key({ label, onPress, size = 'normal', quiet, disabled, accessibilityLabel }: Props) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.key,
        { height: size === 'large' ? 68 : 52 },
        { backgroundColor: pressed ? theme.surfacePressed : quiet ? 'transparent' : theme.surface },
        disabled && styles.disabled,
      ]}>
      <Text variant={size === 'large' ? 'stat' : 'strong'} color={quiet ? 'textSecondary' : 'text'}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  key: { flex: 1, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.35 },
});
