import type { Texts } from '../i18n';
import type { Dart } from './scoring';
import { newX01, throwDart, x01Stats, type X01State } from './x01';

export const MAX_PLAYERS = 4;

export type MatchSetup = {
  /** Nombre de joueurs, de 2 à MAX_PLAYERS. */
  players: number;
  /** Joueur qui commence la première manche. Les suivantes tournent dans l'ordre. */
  starter: number;
  /** Manches à gagner pour remporter la partie. */
  legsToWin: number;
};

/** Ce que le déroulé des tours a besoin de savoir d'un joueur, quel que soit le jeu. */
export type PlayerBase = {
  /** Fléchettes de la volée en cours, vide dès qu'elle se termine. */
  current: Dart[];
  /** Volées terminées de la manche. */
  visits: readonly unknown[];
};

export type Rules<P extends PlayerBase> = {
  newPlayer: () => P;
  /** Joue une fléchette du joueur `turn` et renvoie le nouvel état de tous les joueurs. */
  throwDart: (players: readonly P[], turn: number, dart: Dart) => P[];
  /** Vrai si ce joueur remplit les conditions pour gagner la manche. */
  hasWon: (players: readonly P[], player: number) => boolean;
};

export type MatchState<P extends PlayerBase> = {
  /** Manches terminées : l'état de chaque joueur et le gagnant. */
  legs: { players: P[]; winner: number }[];
  /** Manche en cours, ou la dernière jouée quand la partie est finie. */
  players: P[];
  /** Joueur qui lance. */
  turn: number;
  wins: number[];
  winner: number | null;
};

/** Joueur qui commence une manche, ou la revanche quand toutes les manches sont jouées. */
export const legStarter = (setup: MatchSetup, legsPlayed: number): number =>
  (setup.starter + legsPlayed) % setup.players;

/** Rejoue une partie à plusieurs. Comme en solo, annuler revient à retirer la dernière fléchette. */
export function replayMatch<P extends PlayerBase>(
  rules: Rules<P>,
  setup: MatchSetup,
  darts: readonly Dart[],
): MatchState<P> {
  const newLeg = () => Array.from({ length: setup.players }, rules.newPlayer);
  const state: MatchState<P> = {
    legs: [],
    players: newLeg(),
    turn: setup.starter,
    wins: Array(setup.players).fill(0),
    winner: null,
  };

  for (const dart of darts) {
    if (state.winner !== null) break;
    state.players = rules.throwDart(state.players, state.turn, dart);

    // Au Cricket, une fléchette peut faire gagner un autre joueur. Celui qui lance passe en premier.
    const winner = state.players
      .map((_, i) => (state.turn + i) % setup.players)
      .find((i) => rules.hasWon(state.players, i));
    if (winner !== undefined) {
      state.legs.push({ players: state.players, winner });
      state.wins[winner] += 1;
      if (state.wins[winner] === setup.legsToWin) {
        state.winner = winner;
      } else {
        state.players = newLeg();
        state.turn = legStarter(setup, state.legs.length);
      }
    } else if (state.players[state.turn].current.length === 0) {
      state.turn = (state.turn + 1) % setup.players;
    }
  }
  return state;
}

/** États d'un joueur dans toutes les manches jouées, manche en cours comprise. */
export function playerLegs<P extends PlayerBase>(state: MatchState<P>, player: number): P[] {
  const legs = state.legs.map((leg) => leg.players[player]);
  // Une partie finie garde sa dernière manche dans `players` : ne pas la compter deux fois.
  return state.winner === null ? [...legs, state.players[player]] : legs;
}

export function x01Rules(start: number): Rules<X01State> {
  return {
    newPlayer: () => newX01(start),
    throwDart: (players, turn, dart) => players.map((p, i) => (i === turn ? throwDart(p, dart) : p)),
    hasWon: (players, player) => players[player].finished,
  };
}

export type X01PlayerStats = { darts: number; average: number; best: number; checkoutAttempts: number };

/** Statistiques d'un joueur sur toute la partie. */
export function x01PlayerStats(legs: readonly X01State[]): X01PlayerStats {
  const stats = legs.map(x01Stats);
  const darts = stats.reduce((n, s) => n + s.darts, 0);
  return {
    darts,
    average: darts === 0 ? 0 : stats.reduce((n, s) => n + s.average * s.darts, 0) / darts,
    best: Math.max(...stats.map((s) => s.best)),
    checkoutAttempts: legs.reduce((n, leg) => n + leg.checkoutAttempts, 0),
  };
}

/** Nettoie les prénoms saisis et remplace les vides. */
export const playerNames = (names: readonly string[], t: Texts): string[] =>
  names.map((name, i) => name.trim() || t.match.player(i + 1));

/** Le propriétaire du téléphone est toujours le premier joueur. Son nom suit la langue de l'app. */
export const displayNames = (names: readonly string[], t: Texts): string[] => [t.match.me, ...names.slice(1)];

/** Faux si deux joueurs ont le même prénom. */
export function areUnique(names: readonly string[]): boolean {
  return new Set(names.map((name) => name.toLocaleLowerCase('fr'))).size === names.length;
}
