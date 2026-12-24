import { describe, expect, it } from 'vitest';

import { CRICKET_TARGETS, type CricketOptions, cricketPlayerStats, cricketRules, isUseful } from './cricket';
import { type MatchSetup, playerLegs, replayMatch } from './match';
import { type Dart, MISS } from './scoring';

const T = (segment: number): Dart => ({ segment, multiplier: 3 });
const D = (segment: number): Dart => ({ segment, multiplier: 2 });
const S = (segment: number): Dart => ({ segment, multiplier: 1 });

const setup: MatchSetup = { players: 2, starter: 0, legsToWin: 1 };
const standard: CricketOptions = { points: true, order: 'free' };
const play = (darts: Dart[], options = standard, s = setup) => replayMatch(cricketRules(options), s, darts);
const MISSES = [MISS, MISS, MISS];
/** Ferme tout en huit fléchettes, dans l'ordre. */
const CLOSE_NUMBERS = [T(20), T(19), T(18), ...MISSES, T(17), T(16), T(15), ...MISSES];

describe('cricket', () => {
  it('compte un, deux ou trois selon le simple, le double et le triple', () => {
    const [me] = play([S(20), D(19), T(18)]).players;
    expect(me.marks).toEqual([1, 2, 3, 0, 0, 0, 0]);
    expect(me.points).toBe(0);
    expect(me.visits).toEqual([{ darts: [S(20), D(19), T(18)], marks: 6, points: 0 }]);
  });

  it('compte 25 pour une touche au bull et le centre pour deux', () => {
    const [me] = play([S(25), D(25), D(25)]).players;
    expect(me.marks[6]).toBe(3);
    expect(me.points).toBe(50);
  });

  it('marque avec les touches en trop, y compris celles de la fléchette qui ferme', () => {
    const [me] = play([D(20), T(20), S(20)]).players;
    // Il manquait une touche : le T20 ferme et en laisse deux, puis une de plus.
    expect(me.points).toBe(60);
    expect(me.usefulMarks).toBe(6);
  });

  it('ne rapporte plus rien quand tous ont fermé', () => {
    const state = play([T(20), MISS, MISS, T(20), T(20), MISS, T(20)]);
    expect(state.players.map((p) => p.points)).toEqual([0, 0]);
    expect(state.players[1].usefulMarks).toBe(3);
  });

  it('continue de rapporter à trois tant qu’un seul adversaire est ouvert', () => {
    const state = play([T(20), MISS, MISS, T(20), MISS, MISS, ...MISSES, S(20)], standard, { ...setup, players: 3 });
    expect(state.players[0].points).toBe(20);
  });

  it('ignore les numéros hors jeu', () => {
    const [me] = play([T(14), S(1), MISS]).players;
    expect(me).toMatchObject({ points: 0, usefulMarks: 0, darts: 3 });
  });

  it('gagne en fermant tout, même à égalité de points', () => {
    const state = play([...CLOSE_NUMBERS, D(25), S(25)]);
    expect(state).toMatchObject({ winner: 0, wins: [1, 0] });
  });

  it('ne gagne pas en fermant tout avec moins de points', () => {
    const closed = [T(20), T(19), T(18), T(20), T(20), S(20), T(17), T(16), T(15), ...MISSES, D(25), S(25)];
    // L'adversaire a pris 0 point : le 20 était déjà fermé par les deux.
    expect(play(closed).winner).toBe(0);

    const behind = [MISS, T(19), T(18), T(20), S(20), MISS, T(20), T(17), T(16), ...MISSES, T(15), D(25), S(25)];
    const state = play(behind);
    expect(state.players.map((p) => p.points)).toEqual([0, 20]);
    expect(state.winner).toBeNull();
    // Il rattrape son retard sur une cible encore ouverte chez l'adversaire.
    expect(play([...behind, ...MISSES, S(15)]).winner).toBeNull();
    expect(play([...behind, ...MISSES, S(15), S(15)]).winner).toBe(0);
  });

  it('sans points, le premier à tout fermer gagne', () => {
    const noPoints: CricketOptions = { points: false, order: 'free' };
    const behind = [MISS, T(19), T(18), T(20), T(20), MISS, T(20), T(17), T(16), ...MISSES, T(15), D(25), S(25)];
    const state = play(behind, noPoints);
    expect(state.winner).toBe(0);
    expect(state.players.map((p) => p.points)).toEqual([0, 0]);
  });

  it('peut réserver le bull pour la fin', () => {
    const bullLast: CricketOptions = { points: true, order: 'bull-last' };
    expect(play([D(25), T(15), MISS], bullLast).players[0].marks).toEqual([0, 0, 0, 0, 0, 3, 0]);
    expect(play([...CLOSE_NUMBERS, D(25), S(25)], bullLast).winner).toBe(0);
  });

  it('peut imposer l’ordre du 20 au bull', () => {
    const strict: CricketOptions = { points: false, order: 'strict' };
    expect(play([S(19), T(20), T(18)], strict).players[0].marks).toEqual([3, 0, 0, 0, 0, 0, 0]);
    expect(play([T(20), T(19), T(18)], strict).players[0].marks).toEqual([3, 3, 3, 0, 0, 0, 0]);
    expect(play([...CLOSE_NUMBERS, D(25), S(25)], strict).winner).toBe(0);
  });

  it('signale les cibles qui ne servent plus', () => {
    const useful = (darts: Dart[], options: CricketOptions) => {
      const { players, turn } = play(darts, options);
      return CRICKET_TARGETS.filter((_, i) => isUseful(options, players, turn, i));
    };
    expect(useful([], { points: true, order: 'strict' })).toEqual([20]);
    expect(useful([T(20)], { points: true, order: 'strict' })).toEqual([20, 19]);
    expect(useful([T(20)], { points: false, order: 'strict' })).toEqual([19]);
    expect(useful([T(20)], { points: false, order: 'bull-last' })).toEqual([19, 18, 17, 16, 15]);
    expect(useful([], standard)).toEqual([...CRICKET_TARGETS]);
  });

  it('calcule les touches par volée sur toute la partie', () => {
    const long = { ...setup, legsToWin: 2 };
    const state = play([...CLOSE_NUMBERS, D(25), S(25), ...MISSES, S(20)], standard, long);
    expect(state).toMatchObject({ wins: [1, 0], turn: 0 });
    // 21 touches en 8 fléchettes, puis une touche en une.
    expect(cricketPlayerStats(playerLegs(state, 0))).toEqual({
      darts: 9,
      marks: 22,
      average: expect.closeTo((22 / 9) * 3),
      points: 0,
    });
    expect(cricketPlayerStats([]).average).toBe(0);
  });
});
