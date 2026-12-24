import { describe, expect, it } from 'vitest';

import { suggestCheckout } from './checkout';
import {
  advanceRound,
  correctCheckout,
  isRetry,
  knownCount,
  pickRound,
  quizScores,
  type Review,
  reviewAfter,
  startRound,
} from './checkout-quiz';
import type { Dart } from './scoring';

const T = (segment: number): Dart => ({ segment, multiplier: 3 });
const D = (segment: number): Dart => ({ segment, multiplier: 2 });
const S = (segment: number): Dart => ({ segment, multiplier: 1 });
const now = new Date('2026-12-24T12:00:00.000Z');
const inDays = (n: number) => new Date(now.getTime() + n * 86_400_000).toISOString();
/** Tirage reproductible. */
const seeded = (seed = 1) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

describe('correction d’une sortie', () => {
  const verdict = (score: number, ...darts: Dart[]) => correctCheckout(score, darts).verdict;

  it('accepte tous les chemins valables', () => {
    expect(verdict(84, T(20), D(12))).toBe('best');
    expect(verdict(84, T(16), D(18))).toBe('best');
    expect(verdict(80, S(20), S(20), D(20))).toBe('longer');
    expect(verdict(50, D(25))).toBe('best');
    expect(verdict(170, T(20), T(20), D(25))).toBe('best');
  });

  it('dit pourquoi c’est raté', () => {
    expect(verdict(84)).toBe('skipped');
    expect(correctCheckout(60, [T(20)])).toMatchObject({ verdict: 'no-double', left: 0 });
    expect(correctCheckout(40, [S(19), S(20)])).toMatchObject({ verdict: 'too-much', left: 1 });
    expect(correctCheckout(40, [T(20)])).toMatchObject({ verdict: 'too-much', left: -20 });
    expect(correctCheckout(84, [T(20), S(12)])).toMatchObject({ verdict: 'short', left: 12 });
  });

  it('accepte sa propre réponse pour chaque sortie', () => {
    for (const step of [1, 2, 3] as const) {
      for (const score of quizScores(step)) expect(verdict(score, ...suggestCheckout(score, 3)!)).toBe('best');
    }
  });
});

it('ne demande que des sorties possibles, et toutes', () => {
  const asked = ([1, 2, 3] as const).flatMap(quizScores);
  const possible = Array.from({ length: 180 }, (_, n) => n).filter((n) => suggestCheckout(n, 3) !== null);
  expect(asked).toEqual(possible);
});

describe('répétition espacée', () => {
  it('espace les sorties trouvées et ramène les ratées', () => {
    const first = reviewAfter(undefined, 84, 'best', now);
    expect(first).toEqual({ score: 84, box: 2, dueAt: inDays(3) });
    const due = { ...first, dueAt: inDays(0) };
    expect(reviewAfter(due, 84, 'best', now)).toEqual({ score: 84, box: 3, dueAt: inDays(10) });
    expect(reviewAfter({ ...due, box: 4 }, 84, 'best', now)).toMatchObject({ box: 4, dueAt: inDays(30) });
    expect(reviewAfter({ ...first, box: 4 }, 84, 'short', now)).toEqual({ score: 84, box: 0, dueAt: inDays(0) });
    expect(reviewAfter({ ...due, box: 0 }, 84, 'best', now)).toMatchObject({ box: 1, dueAt: inDays(1) });
    expect(reviewAfter(first, 80, 'longer', now)).toMatchObject({ box: 1, dueAt: inDays(1) });
  });

  it('ne fait pas monter une sortie redemandée en avance', () => {
    const early: Review = { score: 84, box: 2, dueAt: inDays(2) };
    expect(reviewAfter(early, 84, 'best', now)).toEqual({ score: 84, box: 2, dueAt: inDays(3) });
    expect(reviewAfter(early, 84, 'short', now)).toMatchObject({ box: 0 });
  });

  it('compte les sorties connues du palier', () => {
    const reviews: Review[] = [
      { score: 84, box: 2, dueAt: inDays(3) },
      { score: 85, box: 1, dueAt: inDays(1) },
      { score: 40, box: 4, dueAt: inDays(30) },
    ];
    expect(knownCount(2, reviews)).toEqual({ known: 1, total: 40 });
    expect(knownCount(1, reviews)).toEqual({ known: 1, total: 59 });
    expect(knownCount(3, [])).toEqual({ known: 0, total: 63 });
  });

  it('demande d’abord ce qui est à revoir, sans oublier les nouvelles', () => {
    const due = (score: number, box: number): Review => ({ score, box, dueAt: inDays(-1) });
    const three = pickRound(2, [due(84, 0), due(90, 1), due(100, 2), { score: 70, box: 3, dueAt: inDays(5) }], now, seeded());
    expect(three).toHaveLength(10);
    expect(new Set(three).size).toBe(10);
    expect(three).toEqual(expect.arrayContaining([84, 90, 100]));
    expect(three).not.toContain(70);

    const many = quizScores(2).slice(0, 30).map((s, i) => due(s, i < 5 ? 0 : 1));
    const round = pickRound(2, many, now, seeded());
    expect(round.filter((s) => s > 90)).toHaveLength(3);
    expect(round).toEqual(expect.arrayContaining([61, 62, 63, 64, 65]));

    // Tout est connu : on révise quand même, en commençant par ce qui revient le plus tôt.
    const all = quizScores(2).map((score) => ({ score, box: 4, dueAt: inDays(score) }));
    expect(pickRound(2, all, now, seeded()).sort((a, b) => a - b)).toEqual([61, 62, 63, 64, 65, 66, 67, 68, 69, 70]);
  });
});

describe('série', () => {
  it('repose une fois ce qui a été raté', () => {
    let round = startRound([61, 62, 63, 64, 65]);
    round = advanceRound(round, false);
    expect(round.queue).toEqual([62, 63, 64, 61, 65]);
    expect(isRetry(round)).toBe(false);
    for (let i = 0; i < 3; i++) round = advanceRound(round, true);
    expect(isRetry(round)).toBe(true);
    // Ratée deux fois : on passe à la suite, elle reviendra dans une autre série.
    round = advanceRound(round, false);
    expect(round.queue).toEqual([65]);
    round = advanceRound(round, false);
    expect(round.queue).toEqual([65]);
    round = advanceRound(round, true);
    expect(round.queue).toEqual([]);
    expect(round.firstTries.map((t) => t.found)).toEqual([false, true, true, true, false]);
  });
});
