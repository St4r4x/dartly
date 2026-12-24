import { describe, expect, it } from 'vitest';

import { DRILLS, getDrill } from '../darts/drills';
import type { Session } from '../darts/sessions';
import { STEP_RATES, skillForm } from './steps';

/** Exercices donnés du plus récent au plus ancien : identifiant et réussite. */
const runs = (...list: [drillId: string, rate: number][]): Session[] =>
  list.map(([drillId, rate], i) => {
    const darts = getDrill(drillId)!.targets.length * 3;
    return {
      id: list.length - i, kind: 'drill', drillId, darts, hits: Math.round(rate * darts),
      finishedAt: '', durationS: 0, points: null, planItemId: null,
    };
  });
const step = (...list: Parameters<typeof runs>) => skillForm('doubles', runs(...list), 'intermediate').step;

describe('palier', () => {
  it('part du niveau déclaré', () => {
    expect(skillForm('doubles', [], 'beginner').step).toBe(1);
    expect(skillForm('doubles', [], 'intermediate').step).toBe(2);
    expect(skillForm('doubles', [], 'advanced').step).toBe(3);
    // Un seul exercice court ne suffit pas à juger.
    expect(step(['finishing-doubles', 0])).toBe(2);
  });

  it('redescend quand c’est trop dur, remonte quand ça passe', () => {
    expect(step(['finishing-doubles', 0.03], ['finishing-doubles', 0.05])).toBe(1);
    expect(step(['finishing-doubles', 0.1], ['finishing-doubles', 0.08])).toBe(2);
    expect(step(['finishing-doubles', 0.17], ['finishing-doubles', 0.14])).toBe(3);
  });

  it('quitte le palier facile à force de réussites', () => {
    const before: [string, number] = ['finishing-doubles', 0.03];
    expect(step(['near-doubles', 0.5], before, before)).toBe(1);
    expect(step(['near-doubles', 0.42], ['near-doubles', 0.38], ['near-doubles', 0.33], before)).toBe(2);
    expect(step(['near-doubles', 0.25], ['near-doubles', 0.3], ['near-doubles', 0.25], before)).toBe(1);
  });

  it('ne saute pas de palier sur les exercices faciles', () => {
    expect(step(['near-doubles', 1], ['near-doubles', 1])).toBe(2);
    expect(skillForm('singles', runs(['clock', 0.9]), 'advanced').step).toBe(2);
  });

  it('donne la réussite et ce qui est attendu', () => {
    const easy = skillForm('doubles', runs(['near-doubles', 0.25], ['near-doubles', 0.25]), 'beginner');
    expect(easy).toEqual({ step: 1, rate: 0.25, target: STEP_RATES.doubles.pass });
    expect(skillForm('doubles', runs(['doubles-tour', 0.1]), 'intermediate')).toMatchObject({ step: 2, target: 0.14 });
    expect(skillForm('triples', runs(['near-triples', 0.4]), 'beginner')).toMatchObject({ step: 1, rate: null });
  });

  it('a un exercice facile et un exercice moyen pour chaque compétence', () => {
    for (const skill of ['singles', 'doubles', 'triples'] as const) {
      const drills = DRILLS.filter((d) => d.skill === skill);
      expect(drills.map((d) => d.step)).toEqual([...drills.map((d) => d.step)].sort());
      expect(drills.filter((d) => d.step === 1).every((d) => d.counts !== 'target')).toBe(true);
      expect(drills.filter((d) => d.step > 1).every((d) => d.counts === 'target')).toBe(true);
      expect(new Set(drills.map((d) => d.step)).has(2)).toBe(true);
    }
  });
});
