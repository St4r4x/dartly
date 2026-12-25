import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';

import { Fonts } from '@/constants/theme';
import { BOARD_ORDER } from '@/domain/darts/scoring';
import type { NumberStat } from '@/domain/darts/session-log';
import { useTexts } from '@/hooks/use-language';
import { useTheme } from '@/hooks/use-theme';

import { sector } from './geometry';

const SECTORS = BOARD_ORDER.map((_, i) => sector(i, 52, 156));
/** Teinte du numéro le moins réussi : visible, mais loin de la plus forte. */
const FAINTEST = 0.16;

/** Cible teintée selon la réussite de chaque numéro. Les valeurs exactes sont dans la liste qui l'accompagne. */
export function RateBoard({ stats, size }: { stats: readonly NumberStat[]; size: number }) {
  const { progress } = useTexts();
  const theme = useTheme();
  const rates = new Map(stats.map((s) => [s.target.segment, s.hits / s.darts]));
  const best = Math.max(...rates.values());
  const tint = (segment: number) => {
    const rate = rates.get(segment);
    if (rate === undefined) return { fill: 'none', stroke: theme.border, strokeWidth: 1.5 };
    const share = best === 0 ? 0 : rate / best;
    // Le bord, couleur du fond, sépare les cases voisines.
    return { fill: theme.accent, fillOpacity: FAINTEST + (1 - FAINTEST) * share, stroke: theme.surface, strokeWidth: 4 };
  };

  return (
    <Svg
      width={size}
      height={size}
      viewBox="-200 -200 400 400"
      accessible
      accessibilityRole="image"
      accessibilityLabel={progress.boardLabel}>
      {SECTORS.map((d, i) => (
        <Path key={i} d={d} {...tint(BOARD_ORDER[i])} />
      ))}
      {rates.has(25) && <Circle r={40} {...tint(25)} />}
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
  );
}
