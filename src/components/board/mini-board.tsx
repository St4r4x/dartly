import Svg, { Circle, Path } from 'react-native-svg';

import { Board } from '@/constants/theme';
import type { Drill, Skill } from '@/domain/darts/drills';
import type { Dart } from '@/domain/darts/scoring';

import { BOARD_PATHS, R, zonePath } from './geometry';

const RINGS: Record<Skill, { r: number; width: number }> = {
  singles: { r: (R.tripleOut + R.doubleIn) / 2, width: R.doubleIn - R.tripleOut },
  doubles: { r: (R.doubleIn + R.doubleOut) / 2, width: 24 },
  triples: { r: (R.tripleIn + R.tripleOut) / 2, width: 24 },
};

/** Petite cible dont la zone à travailler est allumée. */
export function MiniBoard({ zone, size = 48 }: { zone: Skill | Dart; size?: number }) {
  const extent = R.doubleOut + 12;
  const ring = typeof zone === 'string' ? RINGS[zone] : null;
  return (
    <Svg width={size} height={size} viewBox={`${-extent} ${-extent} ${extent * 2} ${extent * 2}`}>
      <Circle r={extent} fill="#0E1112" />
      <Path d={BOARD_PATHS.black} fill={Board.black} />
      <Path d={BOARD_PATHS.sisal} fill={Board.sisal} fillOpacity={0.75} />
      <Path d={BOARD_PATHS.red} fill={Board.red} />
      <Path d={BOARD_PATHS.green} fill={Board.green} />
      <Circle r={R.outerBull + 6} fill={Board.green} />
      <Circle r={R.bull + 5} fill={Board.red} />
      {ring ? (
        <Circle r={ring.r} fill="none" stroke={Board.yellow} strokeWidth={ring.width} />
      ) : (
        // Une seule zone serait illisible à cette taille : on la grossit.
        <Path d={zonePath(zone as Dart)} fill={Board.yellow} stroke={Board.yellow} strokeWidth={26} strokeLinejoin="round" />
      )}
    </Svg>
  );
}

/** Zone d'un exercice : son unique cible, ou tout l'anneau s'il en change. */
export function drillZone(drill: Drill): Skill | Dart {
  const [first] = drill.targets;
  const single = drill.targets.every((t) => t.segment === first.segment && t.multiplier === first.multiplier);
  return single ? first : drill.skill;
}
