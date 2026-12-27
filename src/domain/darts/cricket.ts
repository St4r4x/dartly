import { type Member, type Rules, turnsOf } from './match';
import type { Dart } from './scoring';

/** Cibles du Cricket, dans l'ordre de jeu. 25 = bull. */
export const CRICKET_TARGETS = [20, 19, 18, 17, 16, 15, 25] as const;
/** Touches nécessaires pour fermer une cible. Un double en vaut deux, un triple trois. */
export const MARKS_TO_CLOSE = 3;

const BULL = CRICKET_TARGETS.length - 1;

/** Libre, bull seulement une fois le reste fermé, ou 20, 19, 18… jusqu'au bull. */
export type CricketOrder = 'free' | 'bull-last' | 'strict';

/**
 * À qui vont les points d'une cible fermée par le lanceur mais encore ouverte ailleurs :
 * à ses adversaires (« cut-throat », le plus petit score gagne), à lui-même (Cricket classique),
 * ou à personne.
 */
export type CricketScoring = 'cut-throat' | 'standard' | 'none';

export type CricketOptions = { scoring: CricketScoring; order: CricketOrder };

export type CricketVisit = {
  /** Touches utiles : celles qui ferment une cible ou donnent des points. */
  marks: number;
  /** Points donnés à chaque joueur par cette volée. */
  points: number[];
};

export type CricketState = {
  /** Touches par cible, de 0 à MARKS_TO_CLOSE, dans l'ordre de CRICKET_TARGETS. */
  marks: number[];
  points: number;
  darts: number;
  current: Dart[];
  /** Bilan provisoire de la volée en cours. */
  pending: CricketVisit;
  visits: CricketVisit[];
};

export const isClosed = (player: CricketState, target: number): boolean =>
  player.marks[target] >= MARKS_TO_CLOSE;

const hasClosedAll = (player: CricketState): boolean => CRICKET_TARGETS.every((_, i) => isClosed(player, i));

/** Effet d'une fléchette qui touche `hits` fois la cible d'indice `target`. */
function resolveHits(
  options: CricketOptions,
  players: readonly CricketState[],
  turn: number,
  target: number,
  hits: number,
): { closing: number; scoring: number } {
  const player = players[turn];
  const required = options.order === 'strict' || (options.order === 'bull-last' && target === BULL) ? target : 0;
  for (let i = 0; i < required; i++) {
    if (!isClosed(player, i)) return { closing: 0, scoring: 0 };
  }
  const closing = Math.min(MARKS_TO_CLOSE - player.marks[target], hits);
  const open = players.some((p, i) => i !== turn && !isClosed(p, target));
  return { closing, scoring: options.scoring !== 'none' && open ? hits - closing : 0 };
}

/** Vrai si toucher cette cible sert encore à quelque chose au joueur `turn`. */
export function isUseful(
  options: CricketOptions,
  players: readonly CricketState[],
  turn: number,
  target: number,
): boolean {
  const { closing, scoring } = resolveHits(options, players, turn, target, 1);
  return closing + scoring > 0;
}

export function cricketRules(options: CricketOptions): Rules<CricketState> {
  return {
    newPlayer: () => ({
      marks: CRICKET_TARGETS.map(() => 0),
      points: 0,
      darts: 0,
      current: [],
      pending: { marks: 0, points: [] },
      visits: [],
    }),

    throwDart: (players, turn, dart) => {
      const target = CRICKET_TARGETS.findIndex((t) => t === dart.segment);
      const { closing, scoring } =
        target === -1 ? { closing: 0, scoring: 0 } : resolveHits(options, players, turn, target, dart.multiplier);
      const gains = players.map((p, i) => {
        const receives = options.scoring === 'cut-throat' ? i !== turn && !isClosed(p, target) : i === turn;
        return receives ? scoring * dart.segment : 0;
      });

      return players.map((p, i) => {
        const points = p.points + gains[i];
        if (i !== turn) return { ...p, points };

        const current = [...p.current, dart];
        const pending = {
          marks: p.pending.marks + closing + scoring,
          points: gains.map((gain, j) => gain + (p.pending.points[j] ?? 0)),
        };
        const over = current.length === 3;
        return {
          marks: p.marks.map((m, j) => (j === target ? m + closing : m)),
          points,
          darts: p.darts + 1,
          current: over ? [] : current,
          pending: over ? { marks: 0, points: [] } : pending,
          visits: over ? [...p.visits, pending] : p.visits,
        };
      });
    },

    // Tout fermer ne suffit pas si un autre a un meilleur score. À égalité, le premier à tout fermer gagne.
    hasWon: (players, player) => {
      const { points } = players[player];
      return (
        hasClosedAll(players[player]) &&
        players.every((p) => (options.scoring === 'cut-throat' ? points <= p.points : points >= p.points))
      );
    },
  };
}

export type CricketPlayerStats = { darts: number; marks: number; average: number; points: number };

/**
 * Statistiques d'un camp sur toute la partie, ou d'un seul de ses joueurs. Les points restent ceux du camp.
 * `average` : touches utiles par volée de trois fléchettes.
 */
export function cricketPlayerStats(legs: readonly CricketState[], member?: Member): CricketPlayerStats {
  const turns = turnsOf(
    legs.flatMap(({ visits, current, pending }) => [
      ...visits.map(({ marks }) => ({ darts: 3, marks })),
      ...(current.length > 0 ? [{ darts: current.length, marks: pending.marks }] : []),
    ]),
    member,
  );
  const darts = turns.reduce((n, turn) => n + turn.darts, 0);
  const marks = turns.reduce((n, turn) => n + turn.marks, 0);
  const points = legs.reduce((n, leg) => n + leg.points, 0);
  return { darts, marks, average: darts === 0 ? 0 : (marks / darts) * 3, points };
}
