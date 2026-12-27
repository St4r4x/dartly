import type { Texts } from '../i18n';
import { type Drill, getDrill, type Skill } from './drills';

type SessionBase = {
  id: number;
  finishedAt: string;
  durationS: number;
  darts: number;
  /** Élément du programme auquel la session répond. */
  planItemId: string | null;
};

export type DrillSession = SessionBase & {
  kind: 'drill';
  drillId: string;
  hits: number;
  points: number | null;
};

export type X01Session = SessionBase & {
  kind: 'x01';
  start: number;
  average: number;
  checkoutAttempts: number;
  /** Résultat d'une partie à plusieurs, null en solo. Le reste de la session ne concerne que le propriétaire du téléphone. */
  match: MatchResult | null;
};

export type CricketSession = SessionBase & {
  kind: 'cricket';
  /** Touches utiles par volée de trois fléchettes. */
  average: number;
  match: MatchResult;
};

/**
 * Camps dans l'ordre de jeu, celui du propriétaire du téléphone en premier.
 * `average` est la moyenne par volée : en points au 501, en touches au Cricket.
 */
export type MatchResult = { players: SideResult[] };

export type SideResult = {
  name: string;
  legs: number;
  average: number;
  /** Joueurs d'une équipe. Absent quand le camp est un joueur seul. */
  members?: { name: string; average: number }[];
};

export type Session = DrillSession | X01Session | CricketSession;
export type NewSession = Omit<DrillSession, 'id'> | Omit<X01Session, 'id'> | Omit<CricketSession, 'id'>;

const isWon = ({ players: [me, ...others] }: MatchResult) => others.every((p) => me.legs > p.legs);

/** Bilan des parties à plusieurs d'un jeu. */
export function matchRecord(sessions: readonly Session[], kind: 'x01' | 'cricket'): { played: number; won: number } {
  const matches = sessions.flatMap((s) => (s.kind === kind && s.match ? [s.match] : []));
  return { played: matches.length, won: matches.filter(isWon).length };
}

/** « Léa et Sam », « gagné 2 à 1 ». Le score n'est utile qu'à deux joueurs et en plusieurs manches. */
export function describeMatch(match: MatchResult, t: Texts): { opponents: string; result: string } {
  const [me, ...others] = match.players;
  const score = others.length === 1 && me.legs + others[0].legs > 1 ? ([me.legs, others[0].legs] as const) : null;
  const names = others.flatMap((side) => side.members?.map((m) => m.name) ?? [side.name]);
  return { opponents: t.list(names), result: t.session.result(isWon(match), score) };
}

export type SkillStat = { rate: number; darts: number };
export type SkillStats = Record<Skill, SkillStat | null>;

/** Compétence mesurée par un exercice. Une zone élargie entraîne, mais ne mesure rien. */
const measuredSkill = (drill: Drill | undefined) => (drill?.counts === 'target' ? drill.skill : undefined);

/** Nombre de fléchettes récentes prises en compte pour estimer le niveau. */
const RECENT_DARTS = 300;

/** Réussite récente d'une compétence. `sessions` doit être trié du plus récent au plus ancien. */
export function skillStat(sessions: readonly Session[], skill: Skill): SkillStat | null {
  let hits = 0;
  let darts = 0;
  for (const s of sessions) {
    if (darts >= RECENT_DARTS) break;
    if (s.kind !== 'drill' || measuredSkill(getDrill(s.drillId)) !== skill) continue;
    hits += s.hits;
    darts += s.darts;
  }
  return darts === 0 ? null : { rate: hits / darts, darts };
}

export function skillStats(sessions: readonly Session[]): SkillStats {
  return {
    singles: skillStat(sessions, 'singles'),
    doubles: skillStat(sessions, 'doubles'),
    triples: skillStat(sessions, 'triples'),
  };
}

/** Moyenne des dernières parties, pondérée par le nombre de fléchettes. */
export function recentAverage(sessions: readonly Session[], games = 5): number | null {
  let played = 0;
  let points = 0;
  let darts = 0;
  for (const s of sessions) {
    if (played === games) break;
    if (s.kind !== 'x01') continue;
    played += 1;
    points += s.average * s.darts;
    darts += s.darts;
  }
  return darts === 0 ? null : points / darts;
}

export type Metric = 'average' | Skill;
export type MetricPoint = { at: string; value: number };

/** Série chronologique d'une mesure (moyenne en points ou en touches, ou réussite de 0 à 1). */
export function metricSeries(sessions: readonly Session[], metric: Metric | 'cricket'): MetricPoint[] {
  return series(sessions, (s) => {
    if (s.kind === 'x01') return metric === 'average' ? s.average : null;
    if (s.kind === 'cricket') return metric === 'cricket' ? s.average : null;
    return measuredSkill(getDrill(s.drillId)) === metric ? s.hits / s.darts : null;
  });
}

/** Réussite aux exercices faciles d'une compétence, où la zone est élargie. Ne se compare pas à `metricSeries`. */
export function easySeries(sessions: readonly Session[], skill: Skill): MetricPoint[] {
  return series(sessions, (s) => {
    const drill = s.kind === 'drill' ? getDrill(s.drillId) : undefined;
    return s.kind === 'drill' && drill?.skill === skill && drill.counts !== 'target' ? s.hits / s.darts : null;
  });
}

function series(sessions: readonly Session[], valueOf: (s: Session) => number | null): MetricPoint[] {
  const points = sessions.flatMap((s) => {
    const value = s.darts > 0 ? valueOf(s) : null;
    return value === null ? [] : [{ at: s.finishedAt, value }];
  });
  return points.sort((a, b) => a.at.localeCompare(b.at));
}
