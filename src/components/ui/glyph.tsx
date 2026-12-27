import Svg, { Path } from 'react-native-svg';

/** Petits dessins au trait, pour les actions. */
const PATHS = {
  play: 'M7 4.5 L18.5 12 L7 19.5 Z',
  detail: 'M5 7 H19 M5 12 H19 M5 17 H13',
  chart: 'M4 18 L9.5 11.5 L13.5 15 L20 6.5',
  skip: 'M5 5.5 L13.5 12 L5 18.5 Z M18.5 5.5 V18.5',
  putBack: 'M8.5 5 L4 9.5 L8.5 14 M4 9.5 H14.5 A5 5 0 0 1 14.5 19.5 H9',
  delete: 'M4.5 7 H19.5 M9.5 7 V4.5 H14.5 V7 M6.5 7 L7.5 19.5 H16.5 L17.5 7 M10.5 10.5 V16 M13.5 10.5 V16',
  abandon: 'M6 6 L18 18 M18 6 L6 18',
  swipe: 'M20 12 H5 M10.5 6.5 L5 12 L10.5 17.5',
  hold: 'M12 9.5 A2.5 2.5 0 1 1 11.99 9.5 Z M12 4 A8 8 0 1 1 11.99 4 Z',
  slideUp: 'M12 20 V5 M6.5 10.5 L12 5 L17.5 10.5',
} as const;

export type GlyphName = keyof typeof PATHS;

export function Glyph({ name, color, size = 24 }: { name: GlyphName; color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={PATHS[name]} fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
