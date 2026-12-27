import { View } from 'react-native';
import { GestureDetector, useCompetingGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';

import { Board, Fonts } from '@/constants/theme';
import { BOARD_ORDER } from '@/domain/darts/scoring';
import type { NumberStat } from '@/domain/darts/session-log';
import { useScrollLock } from '@/hooks/use-scroll-lock';
import { useTexts } from '@/hooks/use-language';
import { useTheme } from '@/hooks/use-theme';

import { haptics } from '@/components/effects/haptics';

import { sector, segmentAt } from './geometry';

const SECTORS = BOARD_ORDER.map((_, i) => sector(i, 52, 156));
/** Teinte du numéro le moins réussi : visible, mais loin de la plus forte. */
const FAINTEST = 0.16;
/** Côté du dessin, dans ses propres unités. */
const VIEW = 400;

type Props = {
  stats: readonly NumberStat[];
  size: number;
  /** Numéro sous le doigt, null sans choix. */
  selected: number | null;
  onSelect: (segment: number | null) => void;
};

/**
 * Cible teintée selon la réussite de chaque numéro. Les valeurs exactes sont dans la liste qui l'accompagne,
 * ou s'affichent en touchant la cible. Doigt maintenu, on passe d'un numéro à l'autre.
 */
export function RateBoard({ stats, size, selected, onSelect }: Props) {
  const { progress } = useTexts();
  const theme = useTheme();
  const { area, lock } = useScrollLock();
  const point = ({ x, y }: { x: number; y: number }) => {
    const segment = segmentAt((x / size - 0.5) * VIEW, (y / size - 0.5) * VIEW);
    if (segment === selected) return;
    if (segment !== null) haptics.press();
    onSelect(segment);
  };
  const tap = useTapGesture({ runOnJS: true, onDeactivate: (e) => !e.canceled && point(e) });
  // Un appui avant de glisser : sans lui, le geste reste celui de la page qui défile.
  const slide = usePanGesture({
    runOnJS: true,
    activateAfterLongPress: 160,
    onActivate: (e) => {
      lock(true);
      point(e);
    },
    onUpdate: point,
    onFinalize: () => lock(false),
  });
  const rates = new Map(stats.map((s) => [s.target.segment, s.hits / s.darts]));
  const best = Math.max(...rates.values());
  const tint = (segment: number) => {
    const rate = rates.get(segment);
    if (rate === undefined) return { fill: 'none', stroke: theme.border, strokeWidth: 1.5 };
    const share = best === 0 ? 0 : rate / best;
    // Le bord, couleur du fond, sépare les cases voisines.
    return {
      fill: theme.accent,
      fillOpacity: FAINTEST + (1 - FAINTEST) * share,
      stroke: theme.surface,
      strokeWidth: 4,
    };
  };

  return (
    <View {...area}>
      <GestureDetector gesture={useCompetingGestures(slide, tap)}>
        <View collapsable={false}>
          <Svg
            width={size}
            height={size}
            viewBox={`${-VIEW / 2} ${-VIEW / 2} ${VIEW} ${VIEW}`}
            accessible
            accessibilityRole="image"
            accessibilityLabel={progress.boardLabel}>
            {SECTORS.map((d, i) => (
              <Path key={i} d={d} {...tint(BOARD_ORDER[i])} />
            ))}
            {rates.has(25) && <Circle r={40} {...tint(25)} />}
            {selected !== null && (
              <Path
                d={
                  selected === 25 ? 'M0 -40 A40 40 0 1 1 -0.01 -40 Z' : SECTORS[BOARD_ORDER.indexOf(selected as never)]
                }
                fill="none"
                stroke={Board.yellow}
                strokeWidth={7}
                strokeLinejoin="round"
              />
            )}
            {BOARD_ORDER.map((n, i) => {
              const angle = (i * 18 * Math.PI) / 180;
              return (
                <SvgText
                  key={n}
                  x={178 * Math.sin(angle)}
                  y={-178 * Math.cos(angle) + 10}
                  fill={theme.text}
                  fontFamily={Fonts.display}
                  fontSize={29}
                  textAnchor="middle">
                  {n}
                </SvgText>
              );
            })}
          </Svg>
        </View>
      </GestureDetector>
    </View>
  );
}
