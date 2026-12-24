import { listNames } from '../format';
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
 * Joueurs dans l'ordre de jeu, le propriétaire du téléphone en premier.
 * `average` est la moyenne par volée : en points au 501, en touches au Cricket.
 */
export type MatchResult = { players: { name: string; legs: number; average: number }[] };

export type Session = DrillSession | X01Session | CricketSession;
export type NewSession = Omit<DrillSession, 'id'> | Omit<X01Session, 'id'> | Omit<CricketSession, 'id'>;

/** « Léa et Sam », « gagné 2 à 1 ». Le score n'est utile qu'à deux joueurs et en plusieurs manches. */
export function describeMatch({ players }: MatchResult): { opponents: string; result: string } {
  const [me, ...others] = players;
  const won = others.every((p) => me.legs > p.legs);
  const score = others.length === 1 && me.legs + others[0].legs > 1 ? ` ${me.legs} à ${others[0].legs}` : '';
  return {
    opponents: listNames(others.map((p) => p.name)),
    result: (won ? 'gagné' : 'perdu') + score,
  };
}

export type SkillStat = { rate: number; darts: number };
export type SkillStats = Record<Skill, SkillStat | null>;

/** Compétence mesurée par un exercice. Une zone élargie entraîne, mais ne mesure rien. */
const measuredSkill = (drill: Drill | undefined) => (drill?.counts === 'target' ? drill.skill : undefined);

/** Nombre de fléchettes récentes prises en compte pour estimer le niveau. */
const RECENT_DARTS = 300;

/** Réussite récente par compétence. `sessions` doit être trié du plus récent au plus ancien. */
export function skillStats(sessions: readonly Session[]): SkillStats {
  const totals: Record<Skill, { hits: number; darts: number }> = {
    singles: { hits: 0, darts: 0 },
    doubles: { hits: 0, darts: 0 },
    triples: { hits: 0, darts: 0 },
  };
  for (const s of sessions) {
    if (s.kind !== 'drill') continue;
    const skill = measuredSkill(getDrill(s.drillId));
    if (!skill || totals[skill].darts >= RECENT_DARTS) continue;
    totals[skill].hits += s.hits;
    totals[skill].darts += s.darts;
  }
  const stat = ({ hits, darts }: { hits: number; darts: number }) =>
    darts === 0 ? null : { rate: hits / darts, darts };
  return {
    singles: stat(totals.singles),
    doubles: stat(totals.doubles),
    triples: stat(totals.triples),
  };
}

/** Moyenne des dernières parties, pondérée par le nombre de fléchettes. */
export function recentAverage(sessions: readonly Session[], games = 5): number | null {
  const recent = sessions.filter((s) => s.kind === 'x01').slice(0, games);
  const darts = recent.reduce((n, s) => n + s.darts, 0);
  if (darts === 0) return null;
  return recent.reduce((n, s) => n + s.average * s.darts, 0) / darts;
}

export type Metric = 'average' | Skill;
export type MetricPoint = { at: string; value: number };

/** Série chronologique d'une mesure (moyenne en points, ou réussite de 0 à 1). */
export function metricSeries(sessions: readonly Session[], metric: Metric): MetricPoint[] {
  const points: MetricPoint[] = [];
  for (const s of sessions) {
    if (s.kind === 'x01') {
      if (metric === 'average') points.push({ at: s.finishedAt, value: s.average });
    } else if (s.kind === 'drill' && s.darts > 0 && measuredSkill(getDrill(s.drillId)) === metric) {
      points.push({ at: s.finishedAt, value: s.hits / s.darts });
    }
  }
  return points.sort((a, b) => a.at.localeCompare(b.at));
}
