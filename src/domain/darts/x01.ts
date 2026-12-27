import { type Dart, dartScore, isOneDartFinish } from './scoring';

export type Visit = {
  darts: Dart[];
  /** Points retenus : 0 si la volée est « bust ». */
  scored: number;
  bust: boolean;
  remainingAfter: number;
};

export type X01State = {
  start: number;
  remaining: number;
  /** Volées terminées. */
  visits: Visit[];
  /** Fléchettes de la volée en cours. */
  current: Dart[];
  finished: boolean;
  /** Fléchettes lancées alors qu'une seule suffisait pour finir. */
  checkoutAttempts: number;
};

export function newX01(start: number): X01State {
  return { start, remaining: start, visits: [], current: [], finished: false, checkoutAttempts: 0 };
}

/** Joue une fléchette (sortie double) et renvoie le nouvel état. */
export function throwDart(state: X01State, dart: Dart): X01State {
  if (state.finished) return state;
  const visitStart = state.visits.at(-1)?.remainingAfter ?? state.start;
  const darts = [...state.current, dart];
  const left = state.remaining - dartScore(dart);
  const finished = left === 0 && dart.multiplier === 2;
  const bust = !finished && left < 2;
  const remaining = bust ? visitStart : left;
  const closed = finished || bust || darts.length === 3;

  return {
    ...state,
    remaining,
    finished,
    visits: closed
      ? [...state.visits, { darts, scored: visitStart - remaining, bust, remainingAfter: remaining }]
      : state.visits,
    current: closed ? [] : darts,
    checkoutAttempts: state.checkoutAttempts + (isOneDartFinish(state.remaining) ? 1 : 0),
  };
}

/**
 * Rejoue une partie à partir de la liste des fléchettes.
 * L'état est entièrement dérivé de cette liste : annuler revient à retirer la dernière.
 */
export function replayX01(start: number, darts: readonly Dart[]): X01State {
  return darts.reduce(throwDart, newX01(start));
}

export type X01Turn = { darts: number; scored: number; checkoutAttempts: number; over: boolean };

/** Bilan de chaque volée d'une manche, volée en cours comprise. */
export function x01Turns(state: X01State): X01Turn[] {
  let left = state.start;
  const attempts = (darts: readonly Dart[]) => {
    let remaining = left;
    return darts.filter((dart) => {
      const reachable = isOneDartFinish(remaining);
      remaining -= dartScore(dart);
      return reachable;
    }).length;
  };
  const turns = state.visits.map((visit) => {
    // Une volée « bust » compte trois fléchettes, comme dans les statistiques officielles.
    const darts = visit.bust ? 3 : visit.darts.length;
    const turn = { darts, scored: visit.scored, checkoutAttempts: attempts(visit.darts), over: true };
    left = visit.remainingAfter;
    return turn;
  });
  if (state.current.length === 0) return turns;
  const scored = state.current.reduce((n, dart) => n + dartScore(dart), 0);
  return [...turns, { darts: state.current.length, scored, checkoutAttempts: attempts(state.current), over: false }];
}

export type X01Stats = {
  /** Moyenne sur 3 fléchettes. */
  average: number;
  /** Moyenne des 9 premières fléchettes, null avant la fin de la troisième volée. */
  first9: number | null;
  darts: number;
  best: number;
  /** Réussite aux doubles de sortie (0 à 1), null sans tentative. */
  checkoutRate: number | null;
};

/** Une volée « bust » compte trois fléchettes, comme dans les statistiques officielles. */
export function x01Stats(state: X01State): X01Stats {
  const closedDarts = state.visits.reduce((n, v) => n + (v.bust ? 3 : v.darts.length), 0);
  const currentScore = state.current.reduce((n, d) => n + dartScore(d), 0);
  const scored = state.visits.reduce((n, v) => n + v.scored, 0) + currentScore;
  const darts = closedDarts + state.current.length;
  const firstThree = state.visits.slice(0, 3);

  return {
    darts,
    average: darts === 0 ? 0 : (scored / darts) * 3,
    first9:
      firstThree.length === 3 && firstThree.every((v) => v.bust || v.darts.length === 3)
        ? firstThree.reduce((n, v) => n + v.scored, 0) / 3
        : null,
    best: state.visits.reduce((max, v) => Math.max(max, v.scored), 0),
    checkoutRate:
      state.checkoutAttempts === 0 ? null : (state.finished ? 1 : 0) / state.checkoutAttempts,
  };
}
