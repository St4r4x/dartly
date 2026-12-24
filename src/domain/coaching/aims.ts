import { DARTS_PER_TARGET, type Drill, getDrill } from '../darts/drills';
import { recentAverage, type Session, skillStats } from '../darts/sessions';
import type { PlanItem } from './plan';

/** Nombre de passages récents qui fixent la barre d'un exercice. */
const RECENT_RUNS = 3;

/**
 * Touches à viser sur un exercice : une de plus que d'habitude. La barre monte donc avec le joueur.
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
      : skillStats(history)[drill.skill]?.rate;
  if (rate === undefined) return null;
  const darts = drill.targets.length * DARTS_PER_TARGET;
  return Math.min(darts, Math.floor(rate * darts + 1e-9) + 1);
}

/** Moyenne à viser dans une partie en solo : le point au-dessus de la moyenne récente. */
export function averageAim(history: readonly Session[]): number | null {
  const average = recentAverage(history);
  return average === null ? null : Math.floor(average + 1e-9) + 1;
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
