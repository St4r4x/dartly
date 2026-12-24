/** Couleurs d'une vraie cible. `yellow` montre toujours ce qu'il faut viser : la zone, la cible ou l'action suivante. */
export const Board = {
  black: '#16191B',
  sisal: '#E9DDBF',
  red: '#C8372D',
  green: '#0B7A4B',
  yellow: '#FFC53D',
  wire: '#AEB8BD',
} as const;

const vise = { primary: Board.yellow, primaryPressed: '#F2B01E', onPrimary: Board.black };

export const Colors = {
  light: {
    ...vise,
    background: '#F3F5F3',
    surface: '#FFFFFF',
    surfacePressed: '#E4E9E5',
    border: '#DCE2DD',
    edge: Board.black,
    text: '#131A16',
    textSecondary: '#59655D',
    accent: '#0B7A4B',
    accentSoft: '#E0F0E7',
    onAccent: '#FFFFFF',
    warn: '#8A5A00',
    danger: '#C8372D',
  },
  dark: {
    ...vise,
    background: '#0F1311',
    surface: '#1B211E',
    surfacePressed: '#2A332E',
    border: '#2C3530',
    edge: '#4F5A5F',
    text: '#EEF2EF',
    textSecondary: '#A0ACA4',
    accent: '#2DBB7D',
    accentSoft: '#17332A',
    onAccent: '#04140C',
    warn: '#E2A83F',
    danger: '#EE6A5E',
  },
} as const;

export type Theme = Record<keyof (typeof Colors)['light'], string>;
export type ThemeColor = keyof Theme;

/** Les grands aplats de couleur. Chacun remplace tout le thème pour ce qui est posé dessus. */
export type Tone = 'green' | 'red' | 'black' | 'sisal';

const onDark = { ...vise, text: '#FFFFFF', accent: Board.yellow, onAccent: Board.black, warn: Board.yellow };

export const Tones: Record<Tone, Theme> = {
  green: {
    ...onDark,
    background: Board.green,
    surface: '#086640',
    surfacePressed: '#075536',
    border: '#2F9468',
    edge: Board.black,
    textSecondary: '#E3F4EB',
    accent: '#FFEBB0',
    accentSoft: '#086640',
    danger: '#FFD9D4',
  },
  red: {
    ...onDark,
    background: Board.red,
    surface: '#B02C23',
    surfacePressed: '#98241C',
    border: '#DB6A61',
    edge: Board.black,
    textSecondary: '#FFF0EE',
    accent: '#FFEBB0',
    accentSoft: '#B02C23',
    danger: '#FFFFFF',
  },
  black: {
    ...onDark,
    background: '#1A1E21',
    surface: '#272D30',
    surfacePressed: '#363E42',
    border: '#3B4448',
    edge: '#4F5A5F',
    textSecondary: '#AEB8BD',
    accentSoft: '#272D30',
    danger: '#FF8A7F',
  },
  sisal: {
    ...vise,
    background: Board.sisal,
    surface: '#F6EFDC',
    surfacePressed: '#DACBA3',
    border: '#CDBD93',
    edge: Board.black,
    text: Board.black,
    textSecondary: '#5A5139',
    accent: '#A9281F',
    accentSoft: '#DCCFA9',
    onAccent: '#FFFFFF',
    warn: '#7A4A00',
    danger: '#A9281F',
  },
};

/** Une famille par graisse : sur Android, `fontWeight` épaissirait artificiellement une police déjà grasse. */
export const Fonts = {
  display: 'SofiaSansExtraCondensed_900Black',
  body: 'SofiaSans_400Regular',
  strong: 'SofiaSans_700Bold',
} as const;

export const Spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const Radius = { sm: 10, md: 14, lg: 22 } as const;

export const MAX_CONTENT_WIDTH = 640;
