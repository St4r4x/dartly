import Svg, { Path } from 'react-native-svg';

import { BOARD_ORDER } from '@/domain/darts/scoring';

import { sector } from './geometry';

const RAYS = BOARD_ORDER.map((_, i) => (i % 2 === 0 ? sector(i, 0.1, 100) : '')).join('');
const GAPS = [
  [46, 53],
  [78, 86],
]
  .map(([inner, outer]) => BOARD_ORDER.map((_, i) => (i % 2 === 1 ? sector(i, inner, outer) : '')).join(''))
  .join('');

/** Quartiers et anneaux de la cible, ton sur ton : le motif des grands aplats de couleur. */
export function Wedges({ size, color, opacity = 1 }: { size: number; color: string; opacity?: number }) {
  return (
    <Svg width={size} height={size} viewBox="-100 -100 200 200" opacity={opacity}>
      <Path d={RAYS} fill={color} />
      <Path d={GAPS} fill={color} />
    </Svg>
  );
}
