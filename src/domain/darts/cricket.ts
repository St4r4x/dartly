import type { Rules } from './match';
import type { Dart } from './scoring';

/** Cibles du Cricket, dans l'ordre de jeu. 25 = bull. */
export const CRICKET_TARGETS = [20, 19, 18, 17, 16, 15, 25] as const;
/** Touches nécessaires pour fermer une cible. Un double en vaut deux, un triple trois. */
export const MARKS_TO_CLOSE = 3;

const BULL = CRICKET_TARGETS.length - 1;

/** Libre, bull seulement une fois le reste fermé, ou 20, 19, 18… jusqu'au bull. */
export type CricketOrder = 'free' | 'bull-last' | 'strict';

export type CricketOptions = {
  /** Avec points, les touches en trop rapportent tant qu'un adversaire n'a pas fermé la cible. */
  points: boolean;
  order: CricketOrder;
};

export type CricketVisit = { darts: Dart[]; marks: number; points: number };

export type CricketState = {
  /** Touches par cible, de 0 à MARKS_TO_CLOSE, dans l'ordre de CRICKET_TARGETS. */
  marks: number[];
  points: number;
  /** Touches utiles : celles qui ferment une cible ou rapportent des points. */
  usefulMarks: number;
  darts: number;
  current: Dart[];
  visits: CricketVisit[];
};

export const isClosed = (player: CricketState, target: number): boolean =>
  player.marks[target] >= MARKS_TO_CLOSE;

const hasClosedAll = (player: CricketState): boolean => CRICKET_TARGETS.every((_, i) => isClosed(player, i));

/** Touches utiles d'une fléchette sur la cible d'indice `target`. */
function countMarks(
  options: CricketOptions,
  players: readonly CricketState[],
  turn: number,
  target: number,
  hits: number,
): { closing: number; scoring: number } {
  const player = players[turn];
  const mustCloseFirst = options.order === 'strict' ? target : options.order === 'bull-last' && target === BULL ? BULL : 0;
  for (let i = 0; i < mustCloseFirst; i++) {
    if (!isClosed(player, i)) return { closing: 0, scoring: 0 };
  }
  const closing = Math.min(MARKS_TO_CLOSE - player.marks[target], hits);
  const open = players.some((p, i) => i !== turn && !isClosed(p, target));
  return { closing, scoring: options.points && open ? hits - closing : 0 };
}

/** Vrai si toucher cette cible sert encore à quelque chose au joueur `turn`. */
export function isUseful(
  options: CricketOptions,
  players: readonly CricketState[],
  turn: number,
  target: number,
): boolean {
  const { closing, scoring } = countMarks(options, players, turn, target, 1);
  return closing + scoring > 0;
}

export function cricketRules(options: CricketOptions): Rules<CricketState> {
  return {
    newPlayer: () => ({
      marks: CRICKET_TARGETS.map(() => 0),
      points: 0,
      usefulMarks: 0,
      darts: 0,
      visits: [],
      current: [],
    }),

    throwDart: (players, turn, dart) => {
      const player = players[turn];
      const target = CRICKET_TARGETS.findIndex((t) => t === dart.segment);
      const { closing, scoring } =
        target === -1 ? { closing: 0, scoring: 0 } : countMarks(options, players, turn, target, dart.multiplier);

      const next: CricketState = {
        marks: player.marks.map((m, i) => (i === target ? m + closing : m)),
        points: player.points + scoring * dart.segment,
        usefulMarks: player.usefulMarks + closing + scoring,
        darts: player.darts + 1,
        visits: player.visits,
        current: [...player.current, dart],
      };
      if (next.current.length < 3) return next;

      const before = player.visits.reduce(
        (sum, v) => ({ marks: sum.marks + v.marks, points: sum.points + v.points }),
        { marks: 0, points: 0 },
      );
      const visit = {
        darts: next.current,
        marks: next.usefulMarks - before.marks,
        points: next.points - before.points,
      };
      return { ...next, visits: [...player.visits, visit], current: [] };
    },

    // Tout fermer ne suffit pas quand on est derrière aux points. À égalité, le premier à tout fermer gagne.
    hasWon: (players, turn) =>
      hasClosedAll(players[turn]) && players.every((p) => p.points <= players[turn].points),
  };
}

export type CricketPlayerStats = { darts: number; marks: number; average: number; points: number };

/** Statistiques d'un joueur sur toute la partie. `average` : touches utiles par volée de trois fléchettes. */
export function cricketPlayerStats(legs: readonly CricketState[]): CricketPlayerStats {
  const total = (value: (leg: CricketState) => number) => legs.reduce((n, leg) => n + value(leg), 0);
  const darts = total((leg) => leg.darts);
  const marks = total((leg) => leg.usefulMarks);
  return { darts, marks, average: darts === 0 ? 0 : (marks / darts) * 3, points: total((leg) => leg.points) };
}
