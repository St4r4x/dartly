import { createContext, type ReactNode, use, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Button, Glyph, type GlyphName, StatRow, Text, Touch } from '@/components/ui';
import { MAX_CONTENT_WIDTH, Spacing } from '@/constants/theme';
import { useTexts } from '@/hooks/use-language';
import { useTheme } from '@/hooks/use-theme';

export type SheetAction = {
  label: string;
  icon: GlyphName;
  /** `main` : le gros bouton, un seul par fiche. `danger` : ce qui retire quelque chose. */
  kind?: 'main' | 'danger';
  onPress: () => void;
};

export type SheetContent = {
  icon?: ReactNode;
  title: string;
  subtitle?: string;
  text?: string;
  stats?: { label: string; value: string }[];
  actions: SheetAction[];
};

const SheetContext = createContext<(content: SheetContent) => void>(() => {});

/** Ouvre une fiche qui monte du bas de l'écran : des infos, puis ce qu'on peut faire. */
export const useSheet = () => use(SheetContext);

export function SheetProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<SheetContent | null>(null);
  return (
    <SheetContext value={setContent}>
      {children}
      {content && <Sheet content={content} onClosed={() => setContent(null)} />}
    </SheetContext>
  );
}

const OPEN = { duration: 260 };
const CLOSE = { duration: 180 };

function Sheet({ content, onClosed }: { content: SheetContent; onClosed: () => void }) {
  const t = useTexts();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const [tooTall, setTooTall] = useState(false);
  const { icon, title, subtitle, text, stats, actions } = content;
  const maxHeight = window.height - insets.top - Spacing.xl;

  const height = useSharedValue(window.height);
  /** Distance sous la position ouverte. */
  const drop = useSharedValue(window.height);
  const close = () => {
    'worklet';
    drop.set(withTiming(height.get(), CLOSE, () => scheduleOnRN(onClosed)));
  };

  const drag = usePanGesture({
    // Une fiche plus haute que l'écran défile, elle ne se tire pas.
    enabled: !tooTall,
    activeOffsetY: 8,
    onUpdate: (e) => {
      'worklet';
      drop.set(Math.max(0, e.translationY));
    },
    onDeactivate: (e) => {
      'worklet';
      if (e.translationY > height.get() / 3 || e.velocityY > 700) close();
      else drop.set(withTiming(0, CLOSE));
    },
  });

  const panel = useAnimatedStyle(() => ({ transform: [{ translateY: drop.get() }] }));
  const shade = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, drop.get() / height.get()) }));

  const act = (action: SheetAction) => {
    close();
    action.onPress();
  };
  const main = actions.find((a) => a.kind === 'main');

  return (
    <Modal transparent statusBarTranslucent navigationBarTranslucent animationType="none" onRequestClose={close}>
      <GestureHandlerRootView style={styles.root}>
        <Animated.View style={[styles.shade, shade]}>
          <Pressable accessibilityRole="button" accessibilityLabel={t.gestures.close} onPress={close} style={styles.fill} />
        </Animated.View>
        <GestureDetector gesture={drag}>
          <Animated.View
            onLayout={(e) => {
              height.set(e.nativeEvent.layout.height);
              // La fiche part du bas une fois sa hauteur connue.
              if (drop.get() >= window.height) {
                drop.set(e.nativeEvent.layout.height);
                drop.set(withTiming(0, OPEN));
              }
            }}
            style={[styles.panel, { backgroundColor: theme.surface, maxHeight }, panel]}>
            <ScrollView
              scrollEnabled={tooTall}
              onContentSizeChange={(_, contentHeight) => setTooTall(contentHeight > maxHeight + 1)}
              contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.lg }]}>
              <View style={[styles.handle, { backgroundColor: theme.border }]} />
              <View style={styles.header}>
                {icon}
                <View style={styles.titles}>
                  <Text variant="title" accessibilityRole="header" style={styles.title}>
                    {title}
                  </Text>
                  {subtitle && <Text variant="caption">{subtitle}</Text>}
                </View>
              </View>
              {text && <Text>{text}</Text>}
              {stats && stats.length > 0 && <StatRow stats={stats} />}
              {main && <Button title={main.label} onPress={() => act(main)} />}
              {actions.length > (main ? 1 : 0) && (
                <View>
                  {actions
                    .filter((a) => a !== main)
                    .map((a) => (
                      <Touch
                        key={a.label}
                        accessibilityRole="button"
                        pressedScale={0.98}
                        onPress={() => act(a)}
                        style={styles.action}>
                        <Glyph name={a.icon} color={a.kind === 'danger' ? theme.danger : theme.text} />
                        <Text variant="strong" color={a.kind === 'danger' ? 'danger' : 'text'}>
                          {a.label}
                        </Text>
                      </Touch>
                    ))}
                </View>
              )}
            </ScrollView>
          </Animated.View>
        </GestureDetector>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  shade: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.55)' },
  fill: { flex: 1 },
  panel: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
  },
  content: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.sm, gap: Spacing.lg },
  handle: { width: 40, height: 5, borderRadius: 3, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg },
  titles: { flex: 1 },
  title: { fontSize: 34, lineHeight: 38 },
  action: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, minHeight: 52 },
});
