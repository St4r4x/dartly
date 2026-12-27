import { useCallback, useRef } from 'react';
import type { View, ViewProps } from 'react-native';

import { SCROLLS } from '@/constants/scrolls';

/**
 * Zone d'un geste qui commence par un appui maintenu : la page défile dessous, sauf quand `lock(true)` l'arrête.
 * Un navigateur ne laisse le faire que si l'écouteur est en place avant que le doigt se pose.
 */
export function useScrollLock(): { area: ViewProps; lock: (locked: boolean) => void } {
  const locked = useRef(false);
  const attach = useCallback((view: View | null) => {
    const node = view as unknown as HTMLElement | null;
    if (!node) return;
    const stop = (e: TouchEvent) => {
      if (locked.current) e.preventDefault();
    };
    node.addEventListener('touchmove', stop, { passive: false });
    return () => node.removeEventListener('touchmove', stop);
  }, []);
  const lock = useCallback((value: boolean) => {
    locked.current = value;
  }, []);
  return { area: { ref: attach, ...SCROLLS } as ViewProps, lock };
}
