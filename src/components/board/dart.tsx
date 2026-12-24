import { View } from 'react-native';
import Animated, { css } from 'react-native-reanimated';
import Svg, { G, Line, Path, Rect } from 'react-native-svg';

/** Fléchette vue de trois quarts, la pointe dans le coin en haut à gauche. */
export function DartDrawing({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 90 90">
      <G transform="rotate(48)">
        <Line x1={0} y1={0} x2={22} y2={0} stroke="#DDE3E6" strokeWidth={2.5} strokeLinecap="round" />
        <Rect x={20} y={-5} width={36} height={10} rx={4} fill="#AEB8BD" />
        {[27, 33, 39, 45].map((x) => (
          <Line key={x} x1={x} y1={-5} x2={x} y2={5} stroke="#7B868C" strokeWidth={2} />
        ))}
        <Line x1={55} y1={0} x2={82} y2={0} stroke="#EEF2EF" strokeWidth={4} />
        <Path d="M74 0 L86 -17 L108 -17 L102 0 Z" fill="#EE6A5E" />
        <Path d="M74 0 L86 17 L108 17 L102 0 Z" fill="#C8372D" />
      </G>
    </Svg>
  );
}

/** Fléchette qui arrive du bas à droite et se plante au point (`x`, `y`) de son parent. */
export function FlyingDart({
  x,
  y,
  size,
  delay = 0,
  duration = 420,
}: {
  x: number;
  y: number;
  size: number;
  delay?: number;
  duration?: number;
}) {
  return (
    <View pointerEvents="none" style={[styles.point, { left: x, top: y }]}>
      <Animated.View
        style={[styles.dart, { width: size, height: size, animationDelay: delay, animationDuration: duration }]}>
        <DartDrawing size={size} />
      </Animated.View>
    </View>
  );
}

const styles = css.create({
  /** Point sans taille : la pointe de la fléchette y arrive. */
  point: { position: 'absolute', width: 0, height: 0 },
  dart: {
    transformOrigin: 'top left',
    animationName: {
      from: { opacity: 0, transform: [{ translateX: 200 }, { translateY: 300 }, { scale: 2.4 }] },
      '35%': { opacity: 1 },
      to: { opacity: 1, transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }] },
    },
    animationTimingFunction: 'ease-in',
    animationFillMode: 'both',
  },
});
