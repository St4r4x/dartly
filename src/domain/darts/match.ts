import type { Dart } from './scoring';
import { newX01, throwDart, x01Stats, type X01State } from './x01';

export const MAX_PLAYERS = 4;

export type MatchSetup = {
  start: number;
  /** Nombre de joueurs, de 2 à MAX_PLAYERS. */
  players: number;
  /** Joueur qui commence la première manche. Les suivantes tournent dans l'ordre. */
  starter: number;
  /** Manches à gagner pour remporter la partie. */
  legsToWin: number;
};

export type MatchState = {
  /** Manches terminées : l'état de chaque joueur et le gagnant. */
  legs: { players: X01State[]; winner: number }[];
  /** Manche en cours, ou la dernière jouée quand la partie est finie. */
  players: X01State[];
  /** Joueur qui lance. */
  turn: number;
  wins: number[];
  winner: number | null;
};

/** Rejoue une partie à plusieurs. Comme en solo, annuler revient à retirer la dernière fléchette. */
export function replayMatch(setup: MatchSetup, darts: readonly Dart[]): MatchState {
  const newLeg = () => Array.from({ length: setup.players }, () => newX01(setup.start));
  const state: MatchState = {
    legs: [],
    players: newLeg(),
    turn: setup.starter,
    wins: Array(setup.players).fill(0),
    winner: null,
  };

  for (const dart of darts) {
    if (state.winner !== null) break;
    const player = throwDart(state.players[state.turn], dart);
    state.players = state.players.map((p, i) => (i === state.turn ? player : p));

    if (player.finished) {
      state.legs.push({ players: state.players, winner: state.turn });
      state.wins[state.turn] += 1;
      if (state.wins[state.turn] === setup.legsToWin) {
        state.winner = state.turn;
      } else {
        state.players = newLeg();
        state.turn = (setup.starter + state.legs.length) % setup.players;
      }
    } else if (player.current.length === 0) {
      state.turn = (state.turn + 1) % setup.players;
    }
  }
  return state;
}

export type PlayerStats = { darts: number; average: number; best: number; checkoutAttempts: number };

/** Statistiques d'un joueur sur toute la partie, manche en cours comprise. */
export function playerStats(state: MatchState, player: number): PlayerStats {
  const legs = state.legs.map((leg) => leg.players[player]);
  if (state.winner === null) legs.push(state.players[player]);

  const stats = legs.map(x01Stats);
  const darts = stats.reduce((n, s) => n + s.darts, 0);
  return {
    darts,
    average: darts === 0 ? 0 : stats.reduce((n, s) => n + s.average * s.darts, 0) / darts,
    best: Math.max(...stats.map((s) => s.best)),
    checkoutAttempts: legs.reduce((n, leg) => n + leg.checkoutAttempts, 0),
  };
}

/** Nettoie les prénoms saisis et remplace les vides. Renvoie null si deux joueurs ont le même. */
export function playerNames(names: readonly string[]): string[] | null {
  const clean = names.map((name, i) => name.trim() || `Joueur ${i + 1}`);
  const unique = new Set(clean.map((name) => name.toLocaleLowerCase('fr')));
  return unique.size === clean.length ? clean : null;
}
