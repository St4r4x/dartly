import { describe, expect, it } from 'vitest';

import { getDrill } from '../darts/drills';
import type { Goal } from './goal';
import { generatePlan, goalSkill, isOutdated, keepStarted, nextSession, rankWeaknesses, skipItem, weekStartOf } from './plan';
import type { SkillForm } from './steps';

const form = (rate: number | null, target: number, step: SkillForm['step'] = 2): SkillForm => ({ rate, target, step });
const measured = { singles: form(0.6, 0.7), doubles: form(0.07, 0.14), triples: form(0.08, 0.1) };
const unknown = { singles: form(null, 0.7), doubles: form(null, 0.14), triples: form(null, 0.1) };
const easy = { singles: form(0.6, 0.75, 1), doubles: form(0.2, 0.35, 1), triples: form(0.4, 0.45, 1) };
const drillIds = (plan: ReturnType<typeof generatePlan>) =>
  plan.sessions.map((s) => s.items.flatMap((i) => i.drillId ?? []));
const options = { level: 'intermediate' as const, weekStart: '2026-12-21', planId: 'p1' };

describe('programme', () => {
  it('met le point le plus en retard en tête', () => {
    expect(rankWeaknesses(measured, 'intermediate')).toEqual(['doubles', 'triples', 'singles']);
    // Sans mesure, un débutant commence par les simples.
    expect(rankWeaknesses(unknown, 'intermediate')[0]).toBe('doubles');
    expect(rankWeaknesses(unknown, 'beginner')[0]).toBe('singles');
  });

  it.each([1, 2, 3, 4, 5, 6, 7])('construit %i séance(s) cohérentes', (sessionsPerWeek) => {
    const plan = generatePlan({ ...options, forms: measured, sessionsPerWeek });
    expect(plan.sessions).toHaveLength(sessionsPerWeek);
    const items = plan.sessions.flatMap((s) => s.items);
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
    expect(items.filter((i) => i.kind === 'throw')).toHaveLength(1);
    for (const s of plan.sessions) {
      const drills = s.items.filter((i) => i.kind === 'drill').map((i) => getDrill(i.drillId!)!);
      expect(drills.some((d) => d.skill === s.focus)).toBe(true);
      expect(new Set(drills.map((d) => d.id)).size).toBe(drills.length);
    }
  });

  it('ne double pas un exercice quand les simples sont le point faible', () => {
    const forms = { singles: form(0.1, 0.7), doubles: form(0.13, 0.14), triples: form(0.1, 0.1) };
    const plan = generatePlan({ ...options, forms, sessionsPerWeek: 3 });
    expect(plan.sessions[0].focus).toBe('singles');
    for (const s of plan.sessions) {
      const ids = s.items.flatMap((i) => i.drillId ?? []);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('explique son choix', () => {
    expect(generatePlan({ ...options, forms: measured, sessionsPerWeek: 3 }).rationale).toBe(
      'Priorité aux doubles : 7 % de réussite pour 14 % visés. Doubles, palier moyen : à 12 % de réussite, tu passes au suivant.',
    );
    expect(generatePlan({ ...options, forms: easy, sessionsPerWeek: 3 }).rationale).toBe(
      'Priorité aux doubles : 20 % de réussite pour 35 % visés. Doubles, palier facile : à 35 % de réussite aux exercices faciles, tu passes au suivant.',
    );
    expect(generatePlan({ ...options, forms: unknown, sessionsPerWeek: 3 }).rationale).toContain('repérage');
  });

  it('adapte les exercices au palier', () => {
    expect(drillIds(generatePlan({ ...options, forms: easy, sessionsPerWeek: 3 }))).toEqual([
      ['half-clock', 'near-doubles'],
      ['around-20', 'near-doubles'],
      ['half-clock', 'near-doubles'],
    ]);
    // Au palier moyen, un exercice facile revient de temps en temps. Les plus durs attendent.
    expect(drillIds(generatePlan({ ...options, forms: measured, sessionsPerWeek: 3 }))).toEqual([
      ['clock', 'finishing-doubles'],
      ['clock', 't20-series'],
      ['clock', 'near-doubles'],
    ]);
    const hard = { ...measured, doubles: form(0.13, 0.4, 3) };
    expect(drillIds(generatePlan({ ...options, forms: hard, sessionsPerWeek: 1 }))).toEqual([['clock', 'doubles-tour']]);
  });

  it('repère un changement de palier', () => {
    const plan = generatePlan({ ...options, forms: measured, sessionsPerWeek: 3 });
    expect(isOutdated(plan, measured)).toBe(false);
    expect(isOutdated(plan, { ...measured, triples: form(0.09, 0.1, 3) })).toBe(true);
    // Programme enregistré avant l'arrivée des paliers.
    expect(isOutdated({ ...plan, steps: undefined }, measured)).toBe(true);
  });

  describe('avec un objectif', () => {
    const goal = (metric: Goal['metric'], target: number): Goal => ({ metric, target, start: null, startedAt: '' });
    const plan = (g: Goal, sessionsPerWeek: number) =>
      generatePlan({ ...options, forms: measured, goal: g, sessionsPerWeek });

    it('choisit la compétence qui fait avancer', () => {
      expect(goalSkill(goal('doubles', 0.3))).toBe('doubles');
      expect(goalSkill(goal('average', 35))).toBe('singles');
      expect(goalSkill(goal('average', 50))).toBe('triples');
    });

    it('y consacre deux séances sur trois, et la troisième à l’autre point faible', () => {
      const focus = (g: Goal) => plan(g, 6).sessions.map((s) => s.focus);
      expect(focus(goal('triples', 0.3))).toEqual(['triples', 'triples', 'doubles', 'triples', 'triples', 'doubles']);
      expect(focus(goal('doubles', 0.3))).toEqual(['doubles', 'doubles', 'triples', 'doubles', 'doubles', 'triples']);
      expect(plan(goal('singles', 0.8), 1).sessions[0].focus).toBe('singles');
    });

    it.each(['average', 'singles', 'doubles', 'triples'] as const)('ne double aucun exercice (%s)', (metric) => {
      for (const s of plan(goal(metric, metric === 'average' ? 30 : 0.9), 7).sessions) {
        const ids = s.items.flatMap((i) => i.drillId ?? []);
        expect(new Set(ids).size).toBe(ids.length);
        expect(ids.some((id) => getDrill(id)!.skill === s.focus)).toBe(true);
      }
    });

    it('explique la semaine', () => {
      expect(plan(goal('average', 50), 3).rationale).toBe(
        'Tes séances travaillent d’abord les triples, ce qui fait le plus monter ta moyenne. Triples, palier moyen : à 8 % de réussite, tu passes au suivant.',
      );
      expect(plan(goal('singles', 0.8), 3).rationale).toBe(
        'Tes séances travaillent d’abord les simples. Simples, palier moyen.',
      );
    });

    it('mesure aussi la vraie zone au palier facile, pour faire avancer l’objectif', () => {
      const week = (g: Goal) => drillIds(generatePlan({ ...options, forms: easy, goal: g, sessionsPerWeek: 2 }));
      expect(week(goal('doubles', 0.1))).toEqual([['half-clock', 'near-doubles'], ['half-clock', 'finishing-doubles']]);
      expect(week(goal('average', 45))).toEqual([['half-clock', 'near-triples'], ['half-clock', 'near-triples']]);
    });

    it('garde les séances commencées quand l’objectif change', () => {
      const old = plan(goal('doubles', 0.3), 3);
      const fresh = generatePlan({
        ...options, planId: 'p2', forms: measured, goal: goal('triples', 0.3), sessionsPerWeek: 3,
      });
      const mixed = keepStarted(old, fresh, new Set([old.sessions[0].items[1].id]));
      expect(mixed.sessions.map((s) => s.focus)).toEqual(['doubles', 'triples', 'doubles']);
      expect(mixed.sessions.map((s) => s.title)).toEqual(['Séance 1', 'Séance 2', 'Séance 3']);
      expect(mixed.sessions[0].id).toBe(old.sessions[0].id);
      expect(mixed.rationale).toBe(fresh.rationale);
      expect(keepStarted(old, fresh, new Set()).sessions).toEqual(fresh.sessions);
    });

    it('laisse à sa place une séance faite dans le désordre', () => {
      const old = plan(goal('doubles', 0.3), 4);
      const renew = (sessionsPerWeek: number) =>
        generatePlan({ ...options, planId: 'p2', forms: measured, goal: goal('triples', 0.3), sessionsPerWeek });
      const done = new Set([old.sessions[2].items[0].id]);
      const ids = (sessionsPerWeek: number) => keepStarted(old, renew(sessionsPerWeek), done).sessions.map((s) => s.id);
      expect(ids(4)).toEqual(['p2-s1', 'p2-s2', 'p1-s3', 'p2-s4']);
      // Avec moins de séances par semaine, le total demandé est respecté.
      expect(ids(2)).toEqual(['p2-s1', 'p1-s3']);
      expect(ids(1)).toEqual(['p1-s3']);
    });
  });

  it('trouve la prochaine séance à faire', () => {
    const plan = generatePlan({ ...options, forms: measured, sessionsPerWeek: 2 });
    const first = new Set(plan.sessions[0].items.map((i) => i.id));
    expect(nextSession(plan, new Set())?.title).toBe('Séance 1');
    expect(nextSession(plan, first)?.title).toBe('Séance 2');
    expect(nextSession(plan, new Set(plan.sessions.flatMap((s) => s.items.map((i) => i.id))))).toBeNull();
  });

  it('laisse passer un élément', () => {
    const plan = generatePlan({ ...options, forms: measured, sessionsPerWeek: 2 });
    const video = plan.sessions[0].items.find((i) => i.kind === 'throw')!;
    const others = new Set(plan.sessions[0].items.filter((i) => i !== video).map((i) => i.id));
    expect(nextSession(plan, others)?.title).toBe('Séance 1');
    const skipped = skipItem(plan, video.id);
    expect(nextSession(skipped, others)?.title).toBe('Séance 2');
    expect(nextSession(skipped, new Set())?.title).toBe('Séance 1');
    // Une séance où l'on a seulement passé un élément est commencée : elle ne change plus.
    const fresh = generatePlan({ ...options, planId: 'p2', forms: measured, sessionsPerWeek: 2 });
    expect(keepStarted(skipped, fresh, new Set()).sessions.map((s) => s.id)).toEqual(['p1-s1', 'p2-s2']);
  });

  it('fait commencer la semaine le lundi', () => {
    expect(weekStartOf(new Date(2026, 11, 24))).toBe('2026-12-21');
    expect(weekStartOf(new Date(2026, 11, 21))).toBe('2026-12-21');
    expect(weekStartOf(new Date(2026, 11, 27, 23, 59))).toBe('2026-12-21');
    expect(weekStartOf(new Date(2027, 0, 1))).toBe('2026-12-28');
  });
});
