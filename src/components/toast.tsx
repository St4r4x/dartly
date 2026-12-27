import { createContext, type ReactNode, use, useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { css, FadeOutDown, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, Touch } from '@/components/ui';
import { Board, MAX_CONTENT_WIDTH, Radius, Spacing } from '@/constants/theme';
import { useTexts } from '@/hooks/use-language';

export type ToastContent = { message: string; onUndo?: () => void };

/** Le temps de lire et de changer d'avis. */
const SHOWN_MS = 6000;
/** Au-dessus de la barre d'onglets. */
const TAB_BAR = 88;

const ToastContext = createContext<(content: ToastContent) => void>(() => {});

/** Affiche un message court en bas de l'écran, avec de quoi annuler. */
export const useToast = () => use(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<(ToastContent & { id: number }) | null>(null);
  const show = useCallback((content: ToastContent) => setToast((t) => ({ ...content, id: (t?.id ?? 0) + 1 })), []);
  return (
    <ToastContext value={show}>
      {children}
      {toast && <Toast key={toast.id} content={toast} onGone={() => setToast((t) => (t === toast ? null : t))} />}
    </ToastContext>
  );
}

function Toast({ content: { message, onUndo }, onGone }: { content: ToastContent; onGone: () => void }) {
  const t = useTexts();
  const still = useReducedMotion();
  const { bottom } = useSafeAreaInsets();
  useEffect(() => {
    const timer = setTimeout(onGone, SHOWN_MS);
    return () => clearTimeout(timer);
  }, [onGone]);

  return (
    <View pointerEvents="box-none" style={[styles.place, { bottom: bottom + TAB_BAR }]}>
      <Animated.View exiting={FadeOutDown.duration(160)} style={[styles.toast, !still && motion.rise]}>
        <View accessibilityLiveRegion="polite" style={styles.message}>
          <Text variant="strong" style={styles.text}>
            {message}
          </Text>
        </View>
        {onUndo && (
          <Touch
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => {
              onUndo();
              onGone();
            }}
            style={styles.undo}>
            <Text variant="heading" style={styles.undoText}>
              {t.undo}
            </Text>
          </Touch>
        )}
        {/* Le temps qui reste pour annuler. */}
        {onUndo && !still && <Animated.View style={[styles.time, motion.shrink]} />}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute', left: 0, right: 0, paddingHorizontal: Spacing.md, alignItems: 'center' },
  toast: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#4F5A5F',
    backgroundColor: Board.black,
    overflow: 'hidden',
  },
  message: { flex: 1, paddingVertical: Spacing.md },
  text: { color: '#FFFFFF' },
  undo: { minHeight: 48, justifyContent: 'center' },
  undoText: { color: Board.yellow },
  time: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, backgroundColor: Board.yellow, transformOrigin: 'left' },
});

const motion = css.create({
  rise: {
    animationName: { from: { opacity: 0, transform: [{ translateY: 40 }] }, to: { opacity: 1, transform: [{ translateY: 0 }] } },
    animationDuration: 220,
    animationTimingFunction: 'ease-out',
  },
  shrink: {
    animationName: { from: { transform: [{ scaleX: 1 }] }, to: { transform: [{ scaleX: 0 }] } },
    animationDuration: SHOWN_MS,
    animationTimingFunction: 'linear',
    animationFillMode: 'forwards',
  },
});
