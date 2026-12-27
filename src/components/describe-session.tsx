import type { ReactNode } from 'react';

import { drillZone, MiniBoard } from '@/components/board/mini-board';
import { CricketIcon, ScoreIcon } from '@/components/plan-icon';
import { getDrill } from '@/domain/darts/drills';
import { describeMatch, type Session } from '@/domain/darts/sessions';
import type { Texts } from '@/domain/i18n';

/** Une session en une ligne : « 501 contre Léa », « 24 déc., gagné 2 à 1 », « 48,2 ». */
export function describeSession(s: Session, t: Texts): { icon: ReactNode; title: string; subtitle: string; value: string } {
  const date = t.shortDate(s.finishedAt);
  if (s.kind === 'x01') {
    const match = s.match && describeMatch(s.match, t);
    return {
      icon: <ScoreIcon score={s.start} />,
      title: match ? t.match.against(String(s.start), match.opponents) : String(s.start),
      subtitle: `${date}, ${match ? match.result : t.darts(s.darts)}`,
      value: t.decimal(s.average),
    };
  }
  if (s.kind === 'cricket') {
    const { opponents, result } = describeMatch(s.match, t);
    return {
      icon: <CricketIcon />,
      title: t.match.against('Cricket', opponents),
      subtitle: `${date}, ${result}`,
      value: t.marksAverage(s.average),
    };
  }
  const drill = getDrill(s.drillId);
  return {
    icon: <MiniBoard zone={drill ? drillZone(drill) : 'singles'} />,
    title: drill ? t.drills[drill.id].name : t.drill,
    subtitle: `${date}, ${t.outOf(s.hits, s.darts)}`,
    value: s.points === null ? t.percent(s.hits / s.darts) : t.session.shortPoints(s.points),
  };
}

/** Chiffres d'une session, sur sa page et dans sa fiche. */
export function sessionStats(session: Session, t: Texts): { label: string; value: string }[] {
  if (session.kind === 'drill') {
    return [
      ...(session.points === null ? [] : [{ label: t.pointsLabel, value: String(session.points) }]),
      { label: t.hitRate, value: t.percent(session.hits / session.darts) },
      { label: t.hitsLabel, value: `${session.hits}/${session.darts}` },
    ];
  }
  if (session.kind === 'cricket') {
    return [
      { label: t.session.marksPerVisit, value: t.decimal(session.average) },
      { label: t.dartsLabel, value: String(session.darts) },
    ];
  }
  return [
    { label: t.averageLabel, value: t.decimal(session.average) },
    { label: t.dartsLabel, value: String(session.darts) },
    { label: t.session.doubleAttempts, value: String(session.checkoutAttempts) },
  ];
}
