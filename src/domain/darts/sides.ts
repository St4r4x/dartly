import type { Texts } from '../i18n';
import {
  displayNames,
  MAX_PLAYERS,
  type MatchState,
  type PlayerBase,
  splitSides,
  type Teams,
  throwerOf,
} from './match';
import type { SideResult } from './sessions';

/** Joueurs d'une partie enregistrée. `teams` manque dans celles d'avant les équipes : chacun jouait pour soi. */
export type Lineup = { names: readonly string[]; teams?: Teams };

const teamsOf = ({ names, teams }: Lineup): Teams => teams ?? names.map(() => 1);

/** Prénoms de chaque camp, celui du propriétaire du téléphone en premier. */
export const sidesOf = (lineup: Lineup, t: Texts): string[][] =>
  splitSides(displayNames(lineup.names, t), teamsOf(lineup));

/** Prénoms de tous les adversaires. */
export const opponentsOf = (lineup: Lineup): string[] => lineup.names.slice(teamsOf(lineup)[0]);

/** Nom court d'un camp : « Léa », ou « Léa + Sam » pour une équipe. */
export const sideLabel = (side: readonly string[]): string => side.join(' + ');

/** Prénom pour une colonne étroite : « Joueur 3 » y perdrait son numéro. */
export function shortName(name: string, t: Texts): string {
  for (let n = 2; n <= MAX_PLAYERS; n++) if (name === t.match.player(n)) return t.match.playerShort(n);
  return name;
}

/** Comment parler d'un camp : pas de prénom pour celui du propriétaire du téléphone, à qui l'app s'adresse. */
export const whoIs = (sides: readonly string[][], side: number, t: Texts): [name: string | null, many: boolean] => [
  side === 0 ? null : t.list(sides[side]),
  sides[side].length > 1,
];

/** Prénom de qui lance dans un camp, null si c'est le propriétaire du téléphone. */
export function throwerName(match: MatchState<PlayerBase>, sides: readonly string[][], side: number): string | null {
  const name = throwerOf(match, sides, side);
  return side === 0 && name === sides[0][0] ? null : name;
}

/** Résultat d'un camp à enregistrer. Une équipe garde aussi la moyenne de chacun. */
export function sideResult(
  side: readonly string[],
  legs: number,
  averageOf: (member?: { at: number; of: number }) => number,
): SideResult {
  const result = { name: sideLabel(side), legs, average: averageOf() };
  if (side.length === 1) return result;
  return { ...result, members: side.map((name, at) => ({ name, average: averageOf({ at, of: side.length }) })) };
}
