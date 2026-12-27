import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Card, Glyph, type GlyphName, Text } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTexts } from '@/hooks/use-language';
import { useTheme } from '@/hooks/use-theme';

const ICONS: readonly GlyphName[] = ['swipe', 'hold', 'slideUp', 'delete'];

/** Les gestes de l'app : on ne les devine pas. `children` : un bouton sous la liste. */
export function GestureTips({ children }: { children?: ReactNode }) {
  const { gestures } = useTexts();
  const theme = useTheme();
  return (
    <Card>
      <Text variant="heading">{gestures.tipsTitle}</Text>
      {gestures.tips.map((tip, i) => (
        <View key={tip} style={styles.tip}>
          <Glyph name={ICONS[i]} color={theme.accent} />
          <Text style={styles.text}>{tip}</Text>
        </View>
      ))}
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  tip: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  text: { flex: 1 },
});
