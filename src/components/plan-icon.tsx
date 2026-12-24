import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { drillZone, MiniBoard } from '@/components/board/mini-board';
import { Text } from '@/components/ui';
import { Board, Fonts } from '@/constants/theme';
import type { PlanItem } from '@/domain/coaching/plan';
import { getDrill } from '@/domain/darts/drills';
import { useTheme } from '@/hooks/use-theme';

/** Dessin d'un élément du programme : zone à viser, partie ou vidéo. */
export function PlanIcon({ item }: { item: PlanItem }) {
  if (item.kind === 'drill') return <MiniBoard zone={drillZone(getDrill(item.drillId!)!)} />;
  if (item.kind === 'x01') return <ScoreIcon score={501} />;
  return <VideoIcon />;
}

export function ScoreIcon({ score }: { score: number | string }) {
  const theme = useTheme();
  return (
    <View style={[styles.round, { backgroundColor: Board.black, borderWidth: 1.5, borderColor: theme.edge }]}>
      <Text style={styles.score}>{score}</Text>
    </View>
  );
}

/** Une barre, une croix, une croix cerclée : la notation du Cricket. */
export function CricketIcon() {
  const line = { stroke: '#FFFFFF', strokeWidth: 3.5, strokeLinecap: 'round' } as const;
  return (
    <View style={[styles.round, { backgroundColor: Board.green }]}>
      <Svg width={30} height={30} viewBox="0 0 30 30">
        <Circle cx={15} cy={15} r={12.5} fill="none" {...line} />
        <Line x1={10} y1={20} x2={20} y2={10} {...line} />
        <Line x1={10} y1={10} x2={20} y2={20} {...line} />
      </Svg>
    </View>
  );
}

export function VideoIcon() {
  return (
    <View style={[styles.round, { backgroundColor: Board.sisal }]}>
      <Svg width={26} height={26} viewBox="0 0 26 26">
        <Circle cx={13} cy={13} r={11} fill={Board.red} />
        <Path d="M10.5 8.5 L18 13 L10.5 17.5 Z" fill="#FFFFFF" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  round: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  score: { fontFamily: Fonts.display, fontSize: 21, lineHeight: 25, color: '#FFFFFF' },
});
