import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';

import { SVG_FONT } from '@/constants/theme';
import { BOARD_ORDER, type Dart, dartLabel } from '@/domain/darts/scoring';

// Rayons en millimètres. Les doubles et triples sont un peu élargis pour rester lisibles.
const R = { bull: 7, outerBull: 17, tripleIn: 95, tripleOut: 109, doubleIn: 156, doubleOut: 170 };
const EDGE = 205;
const COLORS = {
  surround: '#15181A',
  dark: '#1E2224',
  light: '#E9DDBF',
  red: '#C8372D',
  green: '#0B7A4B',
  number: '#F2F2EE',
  target: '#FFC53D',
};

/** Cible stylisée. La zone visée ressort en jaune, le reste s'efface. */
export function Dartboard({ target, size }: { target: Dart | null; size: number }) {
  const wedge = target && target.segment !== 25 ? BOARD_ORDER.findIndex((n) => n === target.segment) : -1;

  return (
    <Svg
      width={size}
      height={size}
      viewBox={`${-EDGE} ${-EDGE} ${EDGE * 2} ${EDGE * 2}`}
      accessibilityRole="image"
      accessibilityLabel={target ? `Cible, zone visée : ${dartLabel(target)}` : 'Cible'}>
      <Circle r={EDGE} fill={COLORS.surround} />
      <G opacity={target ? 0.45 : 1}>
        {BOARD_ORDER.map((n, i) => {
          const even = i % 2 === 0;
          const bed = even ? COLORS.dark : COLORS.light;
          const ring = even ? COLORS.red : COLORS.green;
          return (
            <G key={n}>
              <Path d={sector(i, R.outerBull, R.tripleIn)} fill={bed} />
              <Path d={sector(i, R.tripleIn, R.tripleOut)} fill={ring} />
              <Path d={sector(i, R.tripleOut, R.doubleIn)} fill={bed} />
              <Path d={sector(i, R.doubleIn, R.doubleOut)} fill={ring} />
            </G>
          );
        })}
        <Circle r={R.outerBull} fill={COLORS.green} />
        <Circle r={R.bull} fill={COLORS.red} />
      </G>
      {BOARD_ORDER.map((n, i) => {
        const angle = (i * 18 * Math.PI) / 180;
        const isTarget = i === wedge;
        return (
          <SvgText
            key={n}
            x={187 * Math.sin(angle)}
            y={-187 * Math.cos(angle) + 7}
            fill={isTarget ? COLORS.target : COLORS.number}
            fontFamily={SVG_FONT}
            fontSize={20}
            fontWeight={isTarget ? '700' : '400'}
            textAnchor="middle">
            {n}
          </SvgText>
        );
      })}
      {target && targetPaths(target, wedge)}
    </Svg>
  );
}

function targetPaths(target: Dart, wedge: number) {
  if (target.segment === 25) return <Circle r={target.multiplier === 2 ? R.bull + 3 : R.outerBull} fill={COLORS.target} />;
  const [inner, outer] = {
    1: [R.outerBull, R.doubleOut],
    2: [R.doubleIn, R.doubleOut],
    3: [R.tripleIn, R.tripleOut],
  }[target.multiplier];
  return <Path d={sector(wedge, inner, outer)} fill={COLORS.target} />;
}

/** Portion d'anneau du `i`-ième numéro, 0 étant en haut. */
function sector(i: number, inner: number, outer: number): string {
  const from = ((i * 18 - 9) * Math.PI) / 180;
  const to = ((i * 18 + 9) * Math.PI) / 180;
  const at = (r: number, a: number) => `${(r * Math.sin(a)).toFixed(2)} ${(-r * Math.cos(a)).toFixed(2)}`;
  return `M${at(inner, from)} L${at(outer, from)} A${outer} ${outer} 0 0 1 ${at(outer, to)} L${at(inner, to)} A${inner} ${inner} 0 0 0 ${at(inner, from)} Z`;
}
