import { describe, expect, it } from 'vitest';

import { type MatchSetup, replayMatch, x01Rules } from './match';
import type { Dart, Multiplier } from './scoring';
import { lengthWithoutLastVisit } from './undo';
import { replayX01 } from './x01';

const hit = (segment: number, multiplier: Multiplier = 1): Dart => ({ segment, multiplier });
const T20 = hit(20, 3);
const solo = (start: number) => (darts: readonly Dart[]) => replayX01(start, darts).current.length > 0;

describe('effacer une volée', () => {
  it('efface la volée en cours, sinon la précédente', () => {
    const six = Array.from({ length: 6 }, () => T20);
    expect(lengthWithoutLastVisit([...six, hit(5)], solo(501))).toBe(6);
    expect(lengthWithoutLastVisit([...six, hit(5), hit(1)], solo(501))).toBe(6);
    expect(lengthWithoutLastVisit(six, solo(501))).toBe(3);
    expect(lengthWithoutLastVisit([T20], solo(501))).toBe(0);
    expect(lengthWithoutLastVisit([], solo(501))).toBe(0);
  });

  it('efface une volée annulée avant sa troisième fléchette', () => {
    // 301 : 180, puis 60 et 60 laissent 1, la volée s'arrête là.
    const darts = [T20, T20, T20, T20, T20];
    expect(replayX01(301, darts).visits.at(-1)).toMatchObject({ bust: true });
    expect(lengthWithoutLastVisit(darts, solo(301))).toBe(3);
  });

  it('rend la volée gagnante à celui qui vient de finir la manche', () => {
    const setup: MatchSetup = { players: 2, starter: 0, legsToWin: 2 };
    const midVisit = (darts: readonly Dart[]) =>
      replayMatch(x01Rules(301), setup, darts).players.some((p) => p.current.length > 0);
    // Moi 180, l’autre 3, puis je finis les 121 restants.
    const leg = [T20, T20, T20, hit(1), hit(1), hit(1), T20, hit(11, 3), hit(14, 2)];
    expect(replayMatch(x01Rules(301), setup, leg).wins).toEqual([1, 0]);
    expect(lengthWithoutLastVisit(leg, midVisit)).toBe(6);
  });
});
