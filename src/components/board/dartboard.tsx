import { StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import Svg, { Circle, Defs, Path, RadialGradient, Stop, Text as SvgText } from 'react-native-svg';

import { Board, Fonts } from '@/constants/theme';
import type { Drill } from '@/domain/darts/drills';
import { BOARD_ORDER, type Dart, dartLabel } from '@/domain/darts/scoring';
import { useTexts } from '@/hooks/use-language';

import { FlyingDart } from './dart';
import { BOARD_PATHS, landingPoint, R, zonePath } from './geometry';

const VIEW_BOX = `${-R.edge} ${-R.edge} ${R.edge * 2} ${R.edge * 2}`;

type Props = {
  target: Dart;
  /** Zones qui comptent comme une touche, en plus clair autour de celle visée. */
  counted: readonly Dart[];
  counts: Drill['counts'];
  size: number;
  /** Volée qui vient d'être lancée sur `target` : nombre de touches, ou null en attendant. */
  landed: number | null;
};

/** Cible de l'exercice. La zone visée bat en jaune, puis les fléchettes de la volée s'y plantent. */
export function Dartboard({ target, counted, counts, size, landed }: Props) {
  const t = useTexts();
  const still = useReducedMotion();
  const aimed = BOARD_ORDER.findIndex((n) => n === target.segment);
  const unit = size / (R.edge * 2);

  return (
    <View
      style={{ width: size, height: size }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={t.board(dartLabel(target))}>
      <Svg width={size} height={size} viewBox={VIEW_BOX}>
        <Defs>
          {/* Lumière venue d'en haut, comme sous le spot du pas de tir. */}
          <RadialGradient id="light" cx="42%" cy="24%" r="85%">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.2} />
            <Stop offset="0.45" stopColor="#FFFFFF" stopOpacity={0} />
            <Stop offset="1" stopColor="#000000" stopOpacity={0.45} />
          </RadialGradient>
        </Defs>
        <Circle r={R.edge} fill="#0E1112" />
        <Path d={BOARD_PATHS.black} fill={Board.black} stroke={Board.wire} strokeOpacity={0.35} strokeWidth={0.8} />
        <Path d={BOARD_PATHS.sisal} fill={Board.sisal} stroke={Board.wire} strokeOpacity={0.35} strokeWidth={0.8} />
        <Path d={BOARD_PATHS.red} fill={Board.red} stroke={Board.wire} strokeOpacity={0.6} strokeWidth={1} />
        <Path d={BOARD_PATHS.green} fill={Board.green} stroke={Board.wire} strokeOpacity={0.6} strokeWidth={1} />
        <Circle r={R.outerBull} fill={Board.green} stroke={Board.wire} strokeOpacity={0.6} />
        <Circle r={R.bull} fill={Board.red} stroke={Board.wire} strokeOpacity={0.6} />
        <Circle r={R.edge} fill="url(#light)" />
        <Circle r={R.doubleOut} fill="#0E1112" fillOpacity={0.42} />
        {counts !== 'target' &&
          counted.map((zone) => (
            <Path key={dartLabel(zone)} d={zonePath(zone)} fill={Board.yellow} fillOpacity={0.38} stroke={Board.yellow} strokeWidth={1.5} />
          ))}
        {BOARD_ORDER.map((n, i) => {
          const angle = (i * 18 * Math.PI) / 180;
          return (
            <SvgText
              key={n}
              x={187 * Math.sin(angle)}
              y={-187 * Math.cos(angle) + 10}
              fill={i === aimed || counted.some((z) => z.segment === n) ? Board.yellow : '#DDE3E6'}
              fontFamily={Fonts.display}
              fontSize={28}
              textAnchor="middle">
              {n}
            </SvgText>
          );
        })}
      </Svg>
      <Animated.View
        // Une nouvelle zone relance le battement depuis le début.
        key={dartLabel(target)}
        style={[
          StyleSheet.absoluteFill,
          landed === null && !still && {
            animationName: { from: { opacity: 1 }, '50%': { opacity: 0.55 }, to: { opacity: 1 } },
            animationDuration: 1300,
            animationIterationCount: 3,
            animationTimingFunction: 'ease-in-out',
          },
        ]}>
        <Svg width={size} height={size} viewBox={VIEW_BOX}>
          {target.segment === 25 ? (
            <Circle r={target.multiplier === 2 ? R.bull + 4 : R.outerBull} fill={Board.yellow} />
          ) : (
            <Path d={zonePath(target)} fill={Board.yellow} />
          )}
        </Svg>
      </Animated.View>
      {landed !== null &&
        !still &&
        [0, 1, 2].map((i) => {
          const point = landingPoint(target, i, i < landed, counts);
          return (
            <FlyingDart
              key={i}
              x={size / 2 + point.x * unit}
              y={size / 2 + point.y * unit}
              size={size * 0.24}
              delay={i * 70}
              duration={200}
            />
          );
        })}
    </View>
  );
}
