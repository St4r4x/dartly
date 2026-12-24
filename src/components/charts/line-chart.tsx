import { useState } from 'react';
import { type GestureResponderEvent, StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg';

import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ChartPoint = { x: number; y: number };

type Props = {
  /** Série principale, explorable au doigt. */
  points: ChartPoint[];
  /** Séries de comparaison, en retrait. */
  context?: ChartPoint[][];
  yDomain: [number, number];
  yTicks: number[];
  formatY: (value: number) => string;
  xTicks: { x: number; label: string }[];
  /** Repère vertical nommé. */
  marker?: { x: number; label: string };
  /** Repère horizontal nommé. Il doit tenir dans `yDomain`. */
  goal?: { y: number; label: string };
  activeIndex: number;
  onActiveIndexChange: (index: number) => void;
  accessibilityLabel: string;
};

const HEIGHT = 190;
const PAD = { top: 18, right: 14, bottom: 24, left: 44 };

export function LineChart({
  points,
  context = [],
  yDomain,
  yTicks,
  formatY,
  xTicks,
  marker,
  goal,
  activeIndex,
  onActiveIndexChange,
  accessibilityLabel,
}: Props) {
  const theme = useTheme();
  const still = useReducedMotion();
  const [width, setWidth] = useState(0);

  const xs = [points, ...context].flat().map((p) => p.x);
  const [xMin, xMax] = [Math.min(...xs), Math.max(...xs)];
  const plotWidth = width - PAD.left - PAD.right;
  const plotBottom = HEIGHT - PAD.bottom;
  const toX = (x: number) =>
    xMax === xMin ? PAD.left + plotWidth / 2 : PAD.left + ((x - xMin) / (xMax - xMin)) * plotWidth;
  const toY = (y: number) =>
    plotBottom - ((y - yDomain[0]) / (yDomain[1] - yDomain[0])) * (plotBottom - PAD.top);
  const path = (series: ChartPoint[]) =>
    series.map((p, i) => `${i ? 'L' : 'M'}${toX(p.x).toFixed(1)} ${toY(p.y).toFixed(1)}`).join('');

  const active = points[activeIndex];
  const scrub = (locationX: number) => {
    let nearest = 0;
    points.forEach((p, i) => {
      if (Math.abs(toX(p.x) - locationX) < Math.abs(toX(points[nearest].x) - locationX)) nearest = i;
    });
    if (nearest !== activeIndex) onActiveIndexChange(nearest);
  };
  const onTouch = (e: GestureResponderEvent) => scrub(e.nativeEvent.locationX);

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ text: formatY(active.y) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={({ nativeEvent }) => {
        const next = activeIndex + (nativeEvent.actionName === 'increment' ? 1 : -1);
        if (points[next]) onActiveIndexChange(next);
      }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true}
      onResponderGrant={onTouch}
      onResponderMove={onTouch}
      style={styles.chart}>
      {width > 0 && (
        <Svg width={width} height={HEIGHT} pointerEvents="none">
          {yTicks.map((tick) => (
            <G key={tick}>
              <Line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={toY(tick)}
                y2={toY(tick)}
                stroke={theme.border}
                strokeWidth={1}
              />
              <SvgText x={PAD.left - 8} y={toY(tick) + 4} fill={theme.textSecondary} fontFamily={Fonts.body} fontSize={12} textAnchor="end">
                {formatY(tick)}
              </SvgText>
            </G>
          ))}
          {xTicks.filter(({ x }) => x >= xMin && x <= xMax).map((tick) => (
            <SvgText
              key={tick.x}
              x={toX(tick.x)}
              y={HEIGHT - 6}
              fill={theme.textSecondary}
              fontFamily={Fonts.body} fontSize={12}
              textAnchor={anchor(tick.x, xMin, xMax)}>
              {tick.label}
            </SvgText>
          ))}
          {marker && (
            <G>
              <Line
                x1={toX(marker.x)}
                x2={toX(marker.x)}
                y1={PAD.top}
                y2={plotBottom}
                stroke={theme.textSecondary}
                strokeWidth={1.5}
                strokeDasharray="6 4"
              />
              <SvgText x={toX(marker.x)} y={12} fill={theme.textSecondary} fontFamily={Fonts.body} fontSize={12} textAnchor="middle">
                {marker.label}
              </SvgText>
            </G>
          )}
          {goal && (
            <G>
              <Line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={toY(goal.y)}
                y2={toY(goal.y)}
                stroke={theme.textSecondary}
                strokeWidth={1.5}
                strokeDasharray="6 4"
              />
              {/* À gauche : c'est à droite que la courbe approche de l'objectif. */}
              <SvgText x={PAD.left + 4} y={toY(goal.y) - 6} fill={theme.textSecondary} fontFamily={Fonts.body} fontSize={12}>
                {goal.label}
              </SvgText>
            </G>
          )}
        </Svg>
      )}
      {width > 0 && (
        // La courbe se découvre de gauche à droite.
        <Animated.View
          pointerEvents="none"
          style={[
            styles.series,
            { width },
            !still && {
              animationName: { from: { width: 0 }, to: { width } },
              animationDuration: 700,
              animationTimingFunction: 'ease-out',
            },
          ]}>
        <Svg width={width} height={HEIGHT}>
          <Defs>
            <LinearGradient id="area" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={theme.accent} stopOpacity={0.35} />
              <Stop offset="1" stopColor={theme.accent} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          {context.map((series, i) => (
            <Path key={i} d={path(series)} fill="none" stroke={theme.textSecondary} strokeOpacity={0.45} strokeWidth={1.5} />
          ))}
          {points.length > 1 && (
            <Path
              d={`${path(points)}L${toX(points[points.length - 1].x)} ${plotBottom}L${toX(points[0].x)} ${plotBottom}Z`}
              fill="url(#area)"
            />
          )}
          <Path
            d={path(points)}
            fill="none"
            stroke={theme.accent}
            strokeWidth={3}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <Line
            x1={toX(active.x)}
            x2={toX(active.x)}
            y1={PAD.top}
            y2={plotBottom}
            stroke={theme.textSecondary}
            strokeWidth={1}
          />
          <Circle
            cx={toX(active.x)}
            cy={toY(active.y)}
            r={7}
            fill={theme.accent}
            stroke={theme.background}
            strokeWidth={3}
          />
        </Svg>
        </Animated.View>
      )}
    </View>
  );
}

function anchor(x: number, min: number, max: number): 'start' | 'middle' | 'end' {
  if (min === max) return 'middle';
  return x === min ? 'start' : x === max ? 'end' : 'middle';
}

const styles = StyleSheet.create({
  chart: { height: HEIGHT, width: '100%' },
  series: { position: 'absolute', left: 0, top: 0, height: HEIGHT, overflow: 'hidden' },
});
