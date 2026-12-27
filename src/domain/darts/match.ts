import type { Texts } from '../i18n';
import type { Dart } from './scoring';
import { newX01, throwDart, type X01State, x01Turns } from './x01';

export const MAX_PLAYERS = 8;
/** Camps qui tiennent côte à côte sur un téléphone : des joueurs seuls, ou des équipes. */
const MAX_SIDES = 4;

/** Taille de chaque camp, celui du propriétaire du téléphone en premier. `[1, 1, 1]` : chacun pour soi. */
export type Teams = readonly number[];

/** Façons de répartir les joueurs, de la plus courante à la moins courante. Aucune équipe d'un seul joueur, sauf à trois. */
export function teamOptions(players: number): Teams[] {
  const split = (sides: number) => Array.from({ length: sides }, (_, i) => Math.ceil((players - i) / sides));
  const options: Teams[] = players <= MAX_SIDES ? [split(players)] : [];
  if (players > 2) options.push(split(2));
  // Camps inégaux : le propriétaire du téléphone peut aussi être dans le plus petit.
  if (players > 2 && players % 2 === 1) options.push(split(2).reverse());
  for (let sides = 3; sides <= MAX_SIDES; sides++) if (players >= 2 * sides) options.push(split(sides));
  return options;
}

/** Répartition gardée si elle convient encore au nombre de joueurs, sinon la plus courante. */
export function fitTeams(players: number, teams: Teams | undefined): Teams {
  const options = teamOptions(players);
  return options.find((option) => option.join() === teams?.join()) ?? options[0];
}

export const areTeams = (teams: Teams): boolean => teams.some((size) => size > 1);

/** Range les joueurs dans leurs camps, dans l'ordre. */
export function splitSides<T>(players: readonly T[], teams: Teams): T[][] {
  let from = 0;
  return teams.map((size) => players.slice(from, (from += size)));
}

export type MatchSetup = {
  /** Nombre de camps : des joueurs seuls ou des équipes. */
  players: number;
  /** Camp qui commence la première manche. Les suivantes tournent dans l'ordre. */
  starter: number;
  /** Manches à gagner pour remporter la partie. */
  legsToWin: number;
};

/** Ce que le déroulé des tours a besoin de savoir d'un camp, quel que soit le jeu. Une équipe n'a qu'un score. */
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
  /** Camp qui lance. */
  turn: number;
  /** Tours terminés par chaque camp depuis le début de la partie. */
  turns: number[];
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
    turns: Array(setup.players).fill(0),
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
      state.turns[state.turn] += 1;
      state.legs.push({ players: state.players, winner });
      state.wins[winner] += 1;
      if (state.wins[winner] === setup.legsToWin) {
        state.winner = winner;
      } else {
        state.players = newLeg();
        state.turn = legStarter(setup, state.legs.length);
      }
    } else if (state.players[state.turn].current.length === 0) {
      state.turns[state.turn] += 1;
      state.turn = (state.turn + 1) % setup.players;
    }
  }
  return state;
}

/** Qui lance dans un camp, ou lancera au prochain tour : ses joueurs passent chacun leur tour, d'une manche à l'autre. */
export function throwerOf<T>(match: { turns: readonly number[] }, sides: readonly (readonly T[])[], side: number): T {
  return sides[side][match.turns[side] % sides[side].length];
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

/** Joueur d'une équipe : son rang, et le nombre de joueurs. */
export type Member = { at: number; of: number };

/** Tours d'un joueur parmi ceux de son équipe, ou tous sans `member`. */
export const turnsOf = <T>(turns: readonly T[], member?: Member): T[] =>
  member ? turns.filter((_, i) => i % member.of === member.at) : [...turns];

/** Statistiques d'un camp sur toute la partie, ou d'un seul de ses joueurs. */
export function x01PlayerStats(legs: readonly X01State[], member?: Member): X01PlayerStats {
  const turns = turnsOf(legs.flatMap(x01Turns), member);
  const sum = (value: (turn: (typeof turns)[number]) => number) => turns.reduce((n, turn) => n + value(turn), 0);
  const darts = sum((turn) => turn.darts);
  return {
    darts,
    average: darts === 0 ? 0 : (sum((turn) => turn.scored) / darts) * 3,
    best: Math.max(0, ...turns.filter((turn) => turn.over).map((turn) => turn.scored)),
    checkoutAttempts: sum((turn) => turn.checkoutAttempts),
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
