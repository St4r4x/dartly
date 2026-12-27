import { describe, expect, it } from 'vitest';

import { fr } from '../i18n/fr';
import { cricketPlayerStats, cricketRules } from './cricket';
import { fitTeams, type MatchSetup, playerLegs, replayMatch, splitSides, teamOptions, x01PlayerStats, x01Rules } from './match';
import { type Dart, MISS, type Multiplier } from './scoring';
import { describeMatch } from './sessions';
import { opponentsOf, shortName, sideResult, sidesOf, throwerName, whoIs } from './sides';

const hit = (segment: number, multiplier: Multiplier = 1): Dart => ({ segment, multiplier });
const visit = (...darts: Dart[]) => [...darts, MISS, MISS, MISS].slice(0, 3);

describe('équipes', () => {
  it('propose des équipes selon le nombre de joueurs', () => {
    expect(teamOptions(2)).toEqual([[1, 1]]);
    expect(teamOptions(3)).toEqual([[1, 1, 1], [2, 1], [1, 2]]);
    expect(teamOptions(4)).toEqual([[1, 1, 1, 1], [2, 2]]);
    expect(teamOptions(5)).toEqual([[1, 1, 1, 1, 1], [3, 2], [2, 3]]);
    expect(teamOptions(6).slice(1)).toEqual([[3, 3], [2, 2, 2]]);
    expect(teamOptions(7).slice(1)).toEqual([[4, 3], [3, 4], [3, 2, 2]]);
    expect(teamOptions(8).slice(1)).toEqual([[4, 4], [3, 3, 2], [2, 2, 2, 2]]);
  });

  it('garde la répartition choisie tant qu’elle convient', () => {
    expect(fitTeams(4, [2, 2])).toEqual([2, 2]);
    expect(fitTeams(5, [2, 2])).toEqual([1, 1, 1, 1, 1]);
    expect(fitTeams(2, undefined)).toEqual([1, 1]);
  });

  it('range les joueurs, et lit une partie d’avant les équipes', () => {
    expect(splitSides(['a', 'b', 'c', 'd', 'e'], [2, 3])).toEqual([['a', 'b'], ['c', 'd', 'e']]);
    const team = { names: ['Me', 'Léa', 'Sam', 'Tom'], teams: [2, 2] };
    expect(sidesOf(team, fr)).toEqual([['Moi', 'Léa'], ['Sam', 'Tom']]);
    expect(opponentsOf(team)).toEqual(['Sam', 'Tom']);
    expect(opponentsOf({ names: ['Moi', 'Léa', 'Sam'] })).toEqual(['Léa', 'Sam']);
    expect(['Joueur 12', 'Joueur 3', 'Léa'].map((name) => shortName(name, fr))).toEqual(['Joueur 12', 'J3', 'Léa']);
    expect(whoIs(sidesOf(team, fr), 1, fr)).toEqual(['Sam et Tom', true]);
  });

  const sides = [['Moi', 'Léa'], ['Sam']];
  const setup: MatchSetup = { players: 2, starter: 0, legsToWin: 2 };

  it('fait lancer les joueurs d’une équipe chacun leur tour', () => {
    const order = [0, 3, 6, 9, 12].map((n) => {
      const match = replayMatch(x01Rules(501), setup, Array(n).fill(MISS));
      return throwerName(match, sides, match.turn);
    });
    expect(order).toEqual([null, 'Sam', 'Léa', 'Sam', null]);
  });

  it('garde l’ordre d’une manche à l’autre', () => {
    const v180 = visit(hit(20, 3), hit(20, 3), hit(20, 3));
    // Moi 180, Sam rien, puis Léa finit les 121 : la manche suivante, c'est à moi dans mon équipe.
    const leg = [...v180, ...visit(), hit(20, 3), hit(11, 3), hit(14, 2)];
    const match = replayMatch(x01Rules(301), setup, leg);
    expect(match).toMatchObject({ wins: [1, 0], turn: 1, turns: [2, 1] });
    expect(throwerName(match, sides, 0)).toBeNull();

    // Chaque joueur garde ses propres fléchettes, essais au double compris.
    const legs = playerLegs(match, 0);
    expect(x01PlayerStats(legs)).toEqual({ darts: 6, average: 150.5, best: 180, checkoutAttempts: 1 });
    expect(x01PlayerStats(legs, { at: 0, of: 2 })).toEqual({ darts: 3, average: 180, best: 180, checkoutAttempts: 0 });
    expect(x01PlayerStats(legs, { at: 1, of: 2 })).toEqual({ darts: 3, average: 121, best: 121, checkoutAttempts: 1 });
  });

  it('compte à part les touches de chacun au Cricket', () => {
    const rules = cricketRules({ scoring: 'cut-throat', order: 'free' });
    const darts = [...visit(hit(20, 3)), ...visit(), ...visit(hit(19, 3), hit(18, 3)), ...visit(), hit(17)];
    const legs = playerLegs(replayMatch(rules, setup, darts), 0);
    expect(cricketPlayerStats(legs)).toMatchObject({ darts: 7, marks: 10 });
    expect(cricketPlayerStats(legs, { at: 0, of: 2 })).toMatchObject({ darts: 4, marks: 4 });
    expect(cricketPlayerStats(legs, { at: 1, of: 2 })).toMatchObject({ darts: 3, marks: 6, average: 6 });
  });

  it('enregistre la moyenne de chacun et nomme tous les adversaires', () => {
    const averageOf = (member?: { at: number }) => (member ? [40, 20][member.at] : 30);
    const mine = sideResult(['Moi', 'Léa'], 2, averageOf);
    expect(mine).toEqual({
      name: 'Moi + Léa', legs: 2, average: 30,
      members: [{ name: 'Moi', average: 40 }, { name: 'Léa', average: 20 }],
    });
    const theirs = sideResult(['Sam', 'Tom'], 1, averageOf);
    expect(describeMatch({ players: [mine, theirs] }, fr)).toEqual({ opponents: 'Sam et Tom', result: 'gagné 2 à 1' });
    expect(sideResult(['Sam'], 0, averageOf)).toEqual({ name: 'Sam', legs: 0, average: 30 });
  });
});
