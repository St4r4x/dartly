import { describe, expect, it } from 'vitest';

import { getDrill } from '../darts/drills';
import type { Goal } from './goal';
import { generatePlan, goalSkill, keepStarted, nextSession, rankWeaknesses, weekStartOf } from './plan';

const stat = (rate: number) => ({ rate, darts: 90 });
const measured = { singles: stat(0.5), doubles: stat(0.05), triples: stat(0.15) };
const unknown = { singles: null, doubles: null, triples: null };
const options = { level: 'intermediate' as const, weekStart: '2026-12-21', planId: 'p1' };

describe('programme', () => {
  it('met le point le plus en retard en tête', () => {
    expect(rankWeaknesses(measured, 'intermediate')).toEqual(['doubles', 'triples', 'singles']);
  });

  it.each([1, 2, 3, 4, 5, 6, 7])('construit %i séance(s) cohérentes', (sessionsPerWeek) => {
    const plan = generatePlan({ ...options, stats: measured, sessionsPerWeek });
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
    const stats = { singles: stat(0.1), doubles: stat(0.2), triples: stat(0.17) };
    const plan = generatePlan({ ...options, stats, sessionsPerWeek: 3 });
    expect(plan.sessions[0].focus).toBe('singles');
    for (const s of plan.sessions) {
      const ids = s.items.flatMap((i) => i.drillId ?? []);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('explique son choix', () => {
    expect(generatePlan({ ...options, stats: measured, sessionsPerWeek: 3 }).rationale).toBe(
      'Priorité aux doubles : 5 % de réussite pour 22 % visés.',
    );
    expect(generatePlan({ ...options, stats: unknown, sessionsPerWeek: 3 }).rationale).toContain('repérage');
  });

  describe('avec un objectif', () => {
    const goal = (metric: Goal['metric'], target: number): Goal => ({ metric, target, start: null, startedAt: '' });
    const plan = (g: Goal, sessionsPerWeek: number) =>
      generatePlan({ ...options, stats: measured, goal: g, sessionsPerWeek });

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
        'Tes séances travaillent d’abord les triples, ce qui fait le plus monter ta moyenne.',
      );
      expect(plan(goal('doubles', 0.25), 3).rationale).toBe('Tes séances travaillent d’abord les doubles.');
    });

    it('garde les séances commencées quand l’objectif change', () => {
      const old = plan(goal('doubles', 0.3), 3);
      const fresh = generatePlan({
        ...options, planId: 'p2', stats: measured, goal: goal('triples', 0.3), sessionsPerWeek: 3,
      });
      const mixed = keepStarted(old, fresh, new Set([old.sessions[0].items[1].id]));
      expect(mixed.sessions.map((s) => s.focus)).toEqual(['doubles', 'triples', 'doubles']);
      expect(mixed.sessions.map((s) => s.title)).toEqual(['Séance 1', 'Séance 2', 'Séance 3']);
      expect(mixed.sessions[0].id).toBe(old.sessions[0].id);
      expect(mixed.rationale).toBe(fresh.rationale);
      expect(keepStarted(old, fresh, new Set()).sessions).toEqual(fresh.sessions);
    });
  });

  it('trouve la prochaine séance à faire', () => {
    const plan = generatePlan({ ...options, stats: measured, sessionsPerWeek: 2 });
    const first = new Set(plan.sessions[0].items.map((i) => i.id));
    expect(nextSession(plan, new Set())?.title).toBe('Séance 1');
    expect(nextSession(plan, first)?.title).toBe('Séance 2');
    expect(nextSession(plan, new Set(plan.sessions.flatMap((s) => s.items.map((i) => i.id))))).toBeNull();
  });

  it('fait commencer la semaine le lundi', () => {
    expect(weekStartOf(new Date(2026, 11, 24))).toBe('2026-12-21');
    expect(weekStartOf(new Date(2026, 11, 21))).toBe('2026-12-21');
    expect(weekStartOf(new Date(2026, 11, 27, 23, 59))).toBe('2026-12-21');
    expect(weekStartOf(new Date(2027, 0, 1))).toBe('2026-12-28');
  });
});
