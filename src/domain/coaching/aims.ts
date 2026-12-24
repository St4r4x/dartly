import { DARTS_PER_TARGET, type Drill, getDrill } from '../darts/drills';
import { recentAverage, type Session, skillStats } from '../darts/sessions';
import type { PlanItem } from './plan';

/** Nombre de passages récents qui fixent la barre d'un exercice. */
const RECENT_RUNS = 3;

/** Part des essais où un joueur dans sa forme habituelle passe la barre. */
export const AIM_CHANCE = 2 / 3;

/** Même idée pour une partie : deux sur trois dépassent cette part de la moyenne récente. */
const AVERAGE_RATIO = 0.95;

/** Plus grand nombre de touches atteint avec une probabilité d'au moins `AIM_CHANCE` (loi binomiale). */
function reachableHits(rate: number, darts: number): number {
  if (rate >= 1) return darts;
  let hits = 0;
  let exactly = (1 - rate) ** darts;
  let below = 0;
  while (below + exactly <= 1 - AIM_CHANCE) {
    below += exactly;
    exactly *= ((darts - hits) / (hits + 1)) * (rate / (1 - rate));
    hits += 1;
  }
  return Math.max(1, hits);
}

/**
 * Touches à viser sur un exercice, atteintes deux fois sur trois. La barre suit les résultats, dans les deux sens.
 * null si rien n'est mesuré, ou au Bob's 27 qui a son propre barème.
 * `history` doit être trié du plus récent au plus ancien.
 */
export function drillAim(drill: Drill, history: readonly Session[]): number | null {
  if (drill.scoring === 'bobs27') return null;
  const runs = history.filter((s) => s.kind === 'drill' && s.drillId === drill.id).slice(0, RECENT_RUNS);
  const sum = (count: (s: Session) => number) => runs.reduce((n, s) => n + count(s), 0);
  const rate =
    runs.length > 0
      ? sum((s) => (s.kind === 'drill' ? s.hits : 0)) / sum((s) => s.darts)
      : drill.counts === 'target'
        ? skillStats(history)[drill.skill]?.rate
        : undefined;
  return rate === undefined ? null : reachableHits(rate, drill.targets.length * DARTS_PER_TARGET);
}

/** Meilleur résultat sur un exercice : des touches, ou des points au Bob's 27. null au premier essai. */
export function drillRecord(drill: Drill, history: readonly Session[]): number | null {
  const results = history.flatMap((s) => (s.kind === 'drill' && s.drillId === drill.id ? [s.points ?? s.hits] : []));
  return results.length === 0 ? null : Math.max(...results);
}

/** Moyenne à viser dans une partie en solo, à la portée du joueur dans sa forme habituelle. */
export function averageAim(history: readonly Session[]): number | null {
  const average = recentAverage(history);
  return average === null ? null : Math.floor(average * AVERAGE_RATIO + 1e-9);
}

/** L'élément tel qu'il a été fait : le joueur a pu choisir une version plus facile ou plus dure. */
export function asPlayed(item: PlanItem, sessions: readonly Session[]): PlanItem {
  const played = sessions.find((s) => s.planItemId === item.id);
  const drill = played?.kind === 'drill' ? getDrill(played.drillId) : undefined;
  return drill ? { ...item, drillId: drill.id, title: drill.name, minutes: drill.minutes } : item;
}

export type ItemAim = {
  unit: 'hits' | 'average';
  aim: number | null;
  /** Résultat obtenu, null tant que l'élément n'est pas fait. */
  result: number | null;
  /** Fléchettes de l'exercice, ou de la partie une fois jouée. */
  darts: number;
};

/** Barre d'un élément du programme. Une fois fait, elle reste celle d'avant l'essai. */
export function itemAim(item: PlanItem, sessions: readonly Session[]): ItemAim | null {
  const index = sessions.findIndex((s) => s.planItemId === item.id);
  const played = index === -1 ? null : sessions[index];
  const history = index === -1 ? sessions : sessions.slice(index + 1);

  if (item.kind === 'x01') {
    const result = played?.kind === 'x01' ? played.average : null;
    return { unit: 'average', aim: averageAim(history), result, darts: played?.darts ?? 0 };
  }
  const drill = item.kind === 'drill' ? getDrill(item.drillId!) : undefined;
  if (!drill || drill.scoring === 'bobs27') return null;
  return {
    unit: 'hits',
    aim: drillAim(drill, history),
    result: played?.kind === 'drill' ? played.hits : null,
    darts: drill.targets.length * DARTS_PER_TARGET,
  };
}
