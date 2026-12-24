import { createContext, use } from 'react';

import { Colors, type Theme } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

/** Thème imposé par l'aplat de couleur parent. Voir `Toned`. */
export const ToneContext = createContext<Theme | null>(null);

export function useTheme(): Theme {
  const base = Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];
  return use(ToneContext) ?? base;
}
