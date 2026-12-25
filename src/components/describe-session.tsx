import type { ReactNode } from 'react';

import { drillZone, MiniBoard } from '@/components/board/mini-board';
import { CricketIcon, ScoreIcon } from '@/components/plan-icon';
import { getDrill } from '@/domain/darts/drills';
import { describeMatch, type Session } from '@/domain/darts/sessions';
import { decimal, marksAverage, percent, shortDate } from '@/domain/format';

/** Une session en une ligne : « 501 contre Léa », « 24 déc., gagné 2 à 1 », « 48,2 ». */
export function describeSession(s: Session): { icon: ReactNode; title: string; subtitle: string; value: string } {
  const date = shortDate(s.finishedAt);
  if (s.kind === 'x01') {
    const match = s.match && describeMatch(s.match);
    return {
      icon: <ScoreIcon score={s.start} />,
      title: match ? `${s.start} contre ${match.opponents}` : String(s.start),
      subtitle: `${date}, ${match ? match.result : `${s.darts} fléchettes`}`,
      value: decimal(s.average),
    };
  }
  if (s.kind === 'cricket') {
    const { opponents, result } = describeMatch(s.match);
    return {
      icon: <CricketIcon />,
      title: `Cricket contre ${opponents}`,
      subtitle: `${date}, ${result}`,
      value: marksAverage(s.average),
    };
  }
  const drill = getDrill(s.drillId);
  return {
    icon: <MiniBoard zone={drill ? drillZone(drill) : 'singles'} />,
    title: drill?.name ?? 'Exercice',
    subtitle: `${date}, ${s.hits} sur ${s.darts}`,
    value: s.points === null ? percent(s.hits / s.darts) : `${s.points} pts`,
  };
}
