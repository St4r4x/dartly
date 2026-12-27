import { type Href, Link } from 'expo-router';
import type { ReactNode } from 'react';
import { type AccessibilityActionEvent, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Board, Radius, Spacing } from '@/constants/theme';
import { useTexts } from '@/hooks/use-language';
import { useTheme } from '@/hooks/use-theme';

import { type SwipeAction, SwipeRow } from './swipe-row';
import { Text } from './text';
import { Touch } from './touch';

type Props = {
  title: string;
  subtitle?: string;
  /** Dessin de 48 points à gauche. */
  icon?: ReactNode;
  /** Valeur courte alignée à droite. */
  value?: string;
  /** Dessin à droite, à la place de `value`. */
  trailing?: ReactNode;
  done?: boolean;
  href?: Href;
  /** Action sur place, au lieu d'ouvrir une page. */
  onPress?: () => void;
  /** Ligne qui se déplie : vrai quand son contenu est affiché dessous. */
  expanded?: boolean;
  /** Appui long : ouvre une fiche. */
  onLongPress?: () => void;
  /** Action montrée en glissant la ligne vers la gauche. La fiche de l'appui long doit la proposer aussi. */
  swipe?: SwipeAction;
};

/** Ligne de liste, cliquable si `href` ou `onPress` est fourni. `onLongPress` ne marche que sur une ligne cliquable. */
export function Row({ swipe, ...rest }: Props) {
  return swipe ? (
    <SwipeRow action={swipe}>
      <RowFace swipe={swipe} {...rest} />
    </SwipeRow>
  ) : (
    <RowFace {...rest} />
  );
}

function RowFace({ title, subtitle, icon, value, trailing, done, href, onPress, expanded, onLongPress, swipe }: Props) {
  const t = useTexts();
  const theme = useTheme();
  const content = (
    <>
      {(icon || done !== undefined) && (
        <View accessibilityLabel={done === undefined ? undefined : done ? t.done : t.toDo}>
          {icon ?? <View style={[styles.empty, { borderColor: theme.border }]} />}
          {done && (
            <View style={[styles.badge, icon ? styles.corner : styles.center, { borderColor: theme.surface }]}>
              <Svg width={14} height={14} viewBox="0 0 14 14">
                <Path d="M2.5 7.5 L5.5 10.5 L11.5 3.5" fill="none" stroke={Board.black} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </View>
          )}
        </View>
      )}
      <View style={styles.texts}>
        <Text variant="strong">{title}</Text>
        {subtitle && <Text variant="caption">{subtitle}</Text>}
      </View>
      {value && (
        <Text variant="heading" color="textSecondary" style={styles.value}>
          {value}
        </Text>
      )}
      {trailing}
      {(href || onPress) && (
        <Svg
          width={10}
          height={16}
          viewBox="0 0 10 16"
          style={expanded !== undefined && { transform: [{ rotate: expanded ? '-90deg' : '90deg' }] }}>
          <Path d="M2 2 L8 8 L2 14" fill="none" stroke={theme.textSecondary} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      )}
    </>
  );
  // Un lecteur d'écran ne glisse pas les lignes : il propose les mêmes actions dans son menu.
  const gestures = {
    onLongPress,
    accessibilityActions: [
      ...(swipe ? [{ name: 'swipe', label: swipe.label }] : []),
      ...(onLongPress ? [{ name: 'longpress', label: t.gestures.more }] : []),
    ],
    onAccessibilityAction: ({ nativeEvent }: AccessibilityActionEvent) => {
      if (nativeEvent.actionName === 'swipe') void swipe?.onPress();
      if (nativeEvent.actionName === 'longpress') onLongPress?.();
    },
  };
  if (onPress) {
    return (
      <Touch
        {...gestures}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={onPress}
        pressedScale={0.98}
        style={styles.row}>
        {content}
      </Touch>
    );
  }
  if (!href) return <View style={styles.row}>{content}</View>;
  return (
    <Link href={href} asChild>
      <Touch {...gestures} pressedScale={0.98} style={styles.row}>
        {content}
      </Touch>
    </Link>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, minHeight: 52, borderRadius: Radius.sm },
  texts: { flex: 1, gap: 1 },
  value: { fontVariant: ['tabular-nums'], fontSize: 22 },
  empty: { width: 28, height: 28, borderRadius: 14, borderWidth: 2 },
  badge: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    backgroundColor: Board.yellow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  corner: { right: -5, bottom: -3 },
  center: { left: 2, top: 2 },
});
