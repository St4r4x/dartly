import { StyleSheet, TextInput, type TextInputProps } from 'react-native';

import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = Omit<TextInputProps, 'style'> & { label: string };

/** Champ de texte sur une ligne. `label` est lu par les lecteurs d'écran. */
export function TextField({ label, ...rest }: Props) {
  const theme = useTheme();
  return (
    <TextInput
      accessibilityLabel={label}
      placeholderTextColor={theme.textSecondary}
      style={[styles.field, { color: theme.text, borderColor: theme.border, backgroundColor: theme.background }]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  field: { minHeight: 48, borderWidth: 1, borderRadius: Radius.md, paddingHorizontal: Spacing.md, fontSize: 16, fontFamily: Fonts.strong },
});
