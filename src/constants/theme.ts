import { Platform } from 'react-native';

/** Couleurs reprises d'une cible : vert et rouge des doubles, sur un fond neutre. */
export const Colors = {
  light: {
    background: '#F3F5F3',
    surface: '#FFFFFF',
    surfacePressed: '#E8ECE9',
    border: '#DCE2DD',
    text: '#131A16',
    textSecondary: '#59655D',
    accent: '#0B7A4B',
    accentPressed: '#09633D',
    accentSoft: '#E0F0E7',
    onAccent: '#FFFFFF',
    warn: '#8A5A00',
    danger: '#C8372D',
  },
  dark: {
    background: '#0F1311',
    surface: '#1B211E',
    surfacePressed: '#28302C',
    border: '#2C3530',
    text: '#EEF2EF',
    textSecondary: '#A0ACA4',
    accent: '#1F9D66',
    accentPressed: '#27B377',
    accentSoft: '#17332A',
    onAccent: '#04140C',
    warn: '#E2A83F',
    danger: '#EE6A5E',
  },
} as const;

export type Theme = Record<keyof (typeof Colors)['light'], string>;
export type ThemeColor = keyof Theme;

export const Spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const Radius = { sm: 8, md: 12, lg: 16 } as const;

/** Place prise par la barre d'onglets native, qui flotte au-dessus du contenu. */
export const TAB_BAR_INSET = Platform.select({ ios: 50, android: 80 }) ?? 0;
/** Sur le web, un texte SVG n'hérite pas de la police de l'app. */
export const SVG_FONT = Platform.select({ web: 'system-ui, sans-serif' });

export const MAX_CONTENT_WIDTH = 640;
