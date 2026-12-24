import { describe, expect, it } from 'vitest';

import { getDrill } from '../darts/drills';
import type { Session } from '../darts/sessions';
import { averageAim, drillAim, itemAim } from './aims';
import { describeGoal, type Goal, goalProgress, setGoal, suggestTarget, targetOptions } from './goal';
import type { PlanItem } from './plan';

/** Construit un historique à partir de résultats donnés du plus ancien au plus récent, un par jour. */
const history = (...build: ((base: { id: number; finishedAt: string }) => Session)[]): Session[] =>
  build.map((b, i) => b({ id: i + 1, finishedAt: `2026-12-${String(i + 1).padStart(2, '0')}T12:00:00.000Z` })).reverse();
const game = (average: number, planItemId: string | null = null) => (base: { id: number; finishedAt: string }): Session => ({
  ...base, kind: 'x01', start: 501, durationS: 0, darts: 30, average, checkoutAttempts: 3, match: null, planItemId,
});
const drill = (drillId: string, hits: number, darts = 30, planItemId: string | null = null) =>
  (base: { id: number; finishedAt: string }): Session => ({
    ...base, kind: 'drill', drillId, hits, darts, durationS: 0, points: null, planItemId,
  });
const day = (n: number) => `2026-12-${String(n).padStart(2, '0')}T00:00:00.000Z`;

describe('choix de la cible', () => {
  it('ne propose que des cibles au-dessus du niveau actuel', () => {
    expect(targetOptions('average', 41.2).slice(0, 3)).toEqual([45, 50, 55]);
    expect(targetOptions('average', 45)[0]).toBe(50);
    expect(targetOptions('doubles', 0.25)[0]).toBe(0.3);
    expect(targetOptions('doubles', 0.7)).toEqual([]);
  });

  it('propose un vrai progrès, ou la cible du niveau déclaré sans mesure', () => {
    expect(suggestTarget('average', 41.2, 'beginner')).toBe(45);
    expect(suggestTarget('average', 44.5, 'beginner')).toBe(50);
    expect(suggestTarget('average', null, 'intermediate')).toBe(45);
    expect(suggestTarget('doubles', null, 'intermediate')).toBe(0.25);
    expect(suggestTarget('singles', null, 'beginner')).toBe(0.35);
    expect(suggestTarget('doubles', 0.7, 'advanced')).toBeNull();
  });

  it('se décrit en français', () => {
    expect(describeGoal({ metric: 'average', target: 50 })).toBe('50 de moyenne');
    expect(describeGoal({ metric: 'doubles', target: 0.25 })).toBe('25 % aux doubles');
  });
});

describe('suivi de l’objectif', () => {
  const goal: Goal = { metric: 'average', target: 50, start: 40, startedAt: day(2) };

  it('mesure le chemin parcouru', () => {
    expect(goalProgress(goal, history(game(40)))).toEqual({ start: 40, current: 40, ratio: 0, reached: false });
    expect(goalProgress(goal, history(game(40), game(50)))).toMatchObject({ current: 45, ratio: 0.5 });
    expect(goalProgress(goal, history(game(30)))).toMatchObject({ current: 30, ratio: 0 });
    expect(goalProgress(goal, [])).toEqual({ start: 40, current: null, ratio: 0, reached: false });
  });

  it('part de la première mesure si le niveau était inconnu', () => {
    const blind = { ...goal, start: null, startedAt: day(1) };
    expect(goalProgress(blind, [])).toMatchObject({ start: null, ratio: 0 });
    expect(goalProgress(blind, history(game(30), game(50)))).toMatchObject({ start: 30, current: 40, ratio: 0.5 });
  });

  it('demande trois parties, puis reste atteint', () => {
    const early = { ...goal, startedAt: day(1) };
    expect(goalProgress(early, history(game(60), game(60))).reached).toBe(false);
    expect(goalProgress(early, history(game(60), game(60), game(60)))).toMatchObject({ ratio: 1, reached: true });
    const drop = history(game(60), game(60), game(60), game(10), game(10));
    expect(goalProgress(early, drop)).toMatchObject({ current: 40, ratio: 1, reached: true });
  });

  it('demande assez de fléchettes pour un taux de réussite', () => {
    const doubles: Goal = { metric: 'doubles', target: 0.3, start: 0.1, startedAt: day(1) };
    const good = drill('finishing-doubles', 12, 36);
    expect(goalProgress(doubles, history(good, good)).reached).toBe(false);
    expect(goalProgress(doubles, history(good, good, good)).reached).toBe(true);
  });

  it('garde le départ quand seule la cible change', () => {
    const now = new Date('2026-12-20T10:00:00.000Z');
    const sessions = history(game(40), game(44));
    expect(setGoal(goal, { metric: 'average', target: 60 }, sessions, now)).toEqual({ ...goal, target: 60 });
    const fresh = { metric: 'average', target: 60, start: 42, startedAt: now.toISOString() };
    expect(setGoal(null, { metric: 'average', target: 60 }, sessions, now)).toEqual(fresh);
    // Un objectif atteint laisse place à un nouveau départ.
    const reached = history(game(40), game(60), game(60), game(60));
    expect(setGoal(goal, { metric: 'average', target: 60 }, reached, now)).toMatchObject({ start: 55 });
    expect(setGoal(goal, { metric: 'doubles', target: 0.2 }, sessions, now)).toMatchObject({ start: null });
  });
});

describe('barre à battre', () => {
  const t20 = getDrill('t20-series')!;

  it('demande une touche de plus que les trois derniers passages', () => {
    const runs = history(drill('t20-series', 30), drill('t20-series', 5), drill('t20-series', 4), drill('t20-series', 6));
    expect(drillAim(t20, runs)).toBe(6);
  });

  it('se rabat sur la compétence, sans dépasser le maximum', () => {
    expect(drillAim(t20, history(drill('triples-switch', 9, 45)))).toBe(7);
    expect(drillAim(t20, history(drill('t20-series', 30)))).toBe(30);
    expect(drillAim(t20, history(drill('clock', 40, 60)))).toBeNull();
    expect(drillAim(getDrill('bobs-27')!, history(drill('doubles-tour', 9, 63)))).toBeNull();
  });

  it('vise le point au-dessus de la moyenne récente', () => {
    expect(averageAim(history(game(41.2)))).toBe(42);
    expect(averageAim([])).toBeNull();
  });

  it('garde pour un élément fait la barre d’avant l’essai', () => {
    const item: PlanItem = { id: 'p-1', kind: 'drill', drillId: 't20-series', title: '', minutes: 8 };
    const before = [drill('t20-series', 5)] as const;
    expect(itemAim(item, history(...before))).toEqual({ unit: 'hits', aim: 6, result: null, darts: 30 });
    const after = history(...before, drill('t20-series', 9, 30, 'p-1'), drill('t20-series', 20));
    expect(itemAim(item, after)).toEqual({ unit: 'hits', aim: 6, result: 9, darts: 30 });
    const x01: PlanItem = { id: 'p-2', kind: 'x01', title: '', minutes: 10 };
    expect(itemAim(x01, history(game(40), game(47.5, 'p-2')))).toMatchObject({ aim: 41, result: 47.5 });
    expect(itemAim({ id: 'p-3', kind: 'throw', title: '', minutes: 5 }, after)).toBeNull();
  });
});
