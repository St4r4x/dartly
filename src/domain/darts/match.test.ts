import { describe, expect, it } from 'vitest';

import { fr } from '../i18n/fr';
import { type MatchSetup, playerLegs, areUnique, playerNames, replayMatch as replay, x01PlayerStats, x01Rules } from './match';
import { type Dart, MISS } from './scoring';

const T = (segment: number): Dart => ({ segment, multiplier: 3 });
const D = (segment: number): Dart => ({ segment, multiplier: 2 });
const S = (segment: number): Dart => ({ segment, multiplier: 1 });

const setup: MatchSetup = { players: 2, starter: 0, legsToWin: 1 };
const replayMatch = (s: MatchSetup, darts: Dart[]) => replay(x01Rules(301), s, darts);
const playerStats = (state: ReturnType<typeof replayMatch>, player: number) =>
  x01PlayerStats(playerLegs(state, player));
const V180 = [T(20), T(20), T(20)];
const OUT_121 = [T(20), T(11), D(14)];
const MISSES = [MISS, MISS, MISS];

describe('partie à plusieurs', () => {
  it('passe la main après trois fléchettes', () => {
    expect(replayMatch(setup, [T(20), T(20)]).turn).toBe(0);
    const state = replayMatch(setup, [...V180, S(5)]);
    expect(state.turn).toBe(1);
    expect(state.players.map((p) => p.remaining)).toEqual([121, 296]);
  });

  it('passe la main dès un bust, sans attendre la troisième fléchette', () => {
    const state = replayMatch(setup, [...V180, ...MISSES, T(20), T(20), S(5)]);
    // 121 − 60 − 60 = 1 : volée annulée après deux fléchettes, le S5 est pour l'autre joueur.
    expect(state.players.map((p) => p.remaining)).toEqual([121, 296]);
    expect(state.turn).toBe(1);
  });

  it('fait tourner à trois joueurs depuis celui qui commence', () => {
    const three = { ...setup, players: 3, starter: 2 };
    const turns = [0, 3, 6, 9].map((n) => replayMatch(three, Array(n).fill(MISS)).turn);
    expect(turns).toEqual([2, 0, 1, 2]);
  });

  it('désigne le gagnant et ignore les fléchettes suivantes', () => {
    const state = replayMatch(setup, [...V180, ...MISSES, ...OUT_121, T(20)]);
    expect(state).toMatchObject({ winner: 0, wins: [1, 0], turn: 0 });
    expect(state.players.map((p) => p.remaining)).toEqual([0, 301]);
  });

  it('change de premier lanceur à chaque manche', () => {
    const long = { ...setup, legsToWin: 2 };
    const leg1 = [...V180, ...MISSES, ...OUT_121];
    const afterLeg = replayMatch(long, leg1);
    expect(afterLeg).toMatchObject({ winner: null, wins: [1, 0], turn: 1 });
    expect(afterLeg.players.map((p) => p.remaining)).toEqual([301, 301]);

    // Annuler la fléchette gagnante rouvre la manche.
    expect(replayMatch(long, leg1.slice(0, -1))).toMatchObject({ wins: [0, 0], turn: 0, legs: [] });

    const leg2 = [...V180, ...MISSES, ...OUT_121];
    const afterTwo = replayMatch(long, [...leg1, ...leg2]);
    expect(afterTwo).toMatchObject({ winner: null, wins: [1, 1], turn: 0 });
    expect(replayMatch(long, [...leg1, ...leg2, ...leg1])).toMatchObject({ winner: 0, wins: [2, 1] });
  });

  it('cumule les statistiques de toutes les manches', () => {
    const long = { ...setup, legsToWin: 2 };
    const leg1 = [...V180, ...MISSES, ...OUT_121];
    const running = replayMatch(long, [...leg1, ...V180, S(1)]);
    // Joueur 1 : 301 points en 6 fléchettes, puis un S1. Joueur 2 : 0 en 3, puis 180 en 3.
    expect(playerStats(running, 0)).toEqual({
      darts: 7,
      average: expect.closeTo((302 / 7) * 3),
      best: 180,
      checkoutAttempts: 1,
    });
    expect(playerStats(running, 1)).toEqual({ darts: 6, average: 90, best: 180, checkoutAttempts: 0 });

    // La manche gagnante ne doit pas compter deux fois.
    expect(playerStats(replayMatch(setup, leg1), 0).darts).toBe(6);
  });

  it('gère une partie vide', () => {
    expect(playerStats(replayMatch(setup, []), 1)).toEqual({ darts: 0, average: 0, best: 0, checkoutAttempts: 0 });
  });
});

describe('prénoms', () => {
  it('complète les vides et refuse les doublons', () => {
    expect(playerNames([' Léa ', '', 'Sam'], fr)).toEqual(['Léa', 'Joueur 2', 'Sam']);
    expect(areUnique(['Léa', 'Joueur 2', 'Sam'])).toBe(true);
    expect(areUnique(playerNames(['Léa', 'léa '], fr))).toBe(false);
    expect(areUnique(playerNames(['Joueur 2', ''], fr))).toBe(false);
  });
});
