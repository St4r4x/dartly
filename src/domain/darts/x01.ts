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

/**
 * Rejoue une partie en solo (sortie double) à partir de la liste des fléchettes.
 * L'état est entièrement dérivé de cette liste : annuler revient à retirer la dernière.
 */
export function replayX01(start: number, darts: readonly Dart[]): X01State {
  const state: X01State = {
    start,
    remaining: start,
    visits: [],
    current: [],
    finished: false,
    checkoutAttempts: 0,
  };
  let visitStart = start;

  const closeVisit = (bust: boolean) => {
    if (bust) state.remaining = visitStart;
    state.visits.push({
      darts: state.current,
      scored: visitStart - state.remaining,
      bust,
      remainingAfter: state.remaining,
    });
    state.current = [];
    visitStart = state.remaining;
  };

  for (const dart of darts) {
    if (state.finished) break;
    if (isOneDartFinish(state.remaining)) state.checkoutAttempts += 1;
    state.current = [...state.current, dart];
    const next = state.remaining - dartScore(dart);

    if (next === 0 && dart.multiplier === 2) {
      state.remaining = 0;
      state.finished = true;
      closeVisit(false);
    } else if (next < 2) {
      closeVisit(true);
    } else {
      state.remaining = next;
      if (state.current.length === 3) closeVisit(false);
    }
  }
  return state;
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
