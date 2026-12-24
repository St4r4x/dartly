import { View } from 'react-native';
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

/**
 * Réduction du dessin. Sur téléphone, un SVG devient une image de sa taille affichée : plus de 30 Mo pour un motif
 * qui dépasse l'écran. Des formes aussi grandes, ton sur ton, supportent d'être dessinées en petit puis agrandies.
 */
const REDUCTION = 3;

/** Quartiers et anneaux de la cible, ton sur ton : le motif des grands aplats de couleur. */
export function Wedges({ size, color, opacity = 1 }: { size: number; color: string; opacity?: number }) {
  const drawn = size / REDUCTION;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: drawn, height: drawn, transform: [{ scale: REDUCTION }] }}>
        <Svg width={drawn} height={drawn} viewBox="-100 -100 200 200" opacity={opacity}>
          <Path d={RAYS} fill={color} />
          <Path d={GAPS} fill={color} />
        </Svg>
      </View>
    </View>
  );
}
