import { describe, expect, it } from 'vitest';

import { getDrill } from '../darts/drills';
import { generatePlan, nextSession, rankWeaknesses, weekStartOf } from './plan';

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
