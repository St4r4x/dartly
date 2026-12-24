import { type Href, Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Text } from './text';

type Props = {
  title: string;
  subtitle?: string;
  /** Valeur courte alignée à droite. */
  value?: string;
  done?: boolean;
  href?: Href;
};

/** Ligne de liste, cliquable si `href` est fourni. */
export function Row({ title, subtitle, value, done, href }: Props) {
  const theme = useTheme();
  const content = (
    <>
      {done !== undefined && (
        <View
          accessibilityLabel={done ? 'Fait' : 'À faire'}
          style={[
            styles.check,
            { borderColor: done ? theme.accent : theme.border, backgroundColor: done ? theme.accent : 'transparent' },
          ]}>
          {done && (
            <Text color="onAccent" style={styles.checkMark}>
              ✓
            </Text>
          )}
        </View>
      )}
      <View style={styles.texts}>
        <Text variant="strong">{title}</Text>
        {subtitle && <Text variant="caption">{subtitle}</Text>}
      </View>
      {value && (
        <Text color="textSecondary" style={styles.value}>
          {value}
        </Text>
      )}
      {href && <Text color="textSecondary">›</Text>}
    </>
  );
  if (!href) return <View style={styles.row}>{content}</View>;
  return (
    <Link href={href} asChild>
      <Pressable
        style={StyleSheet.flatten([styles.row, styles.pressable])}
        android_ripple={{ color: theme.surfacePressed }}>
        {content}
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, minHeight: 44 },
  pressable: { borderRadius: Radius.sm },
  texts: { flex: 1, gap: 2 },
  value: { fontVariant: ['tabular-nums'] },
  check: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMark: { fontSize: 13, lineHeight: 16, fontWeight: '700' },
});
