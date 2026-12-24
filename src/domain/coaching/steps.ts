import { DRILLS, getDrill, type Skill, type Step } from '../darts/drills';
import { type Session, skillStats } from '../darts/sessions';
import { type Level, TARGET_RATES } from './level';

/** Palier de départ, tant que les résultats ne disent rien. */
export const START_STEPS: Record<Level, Step> = { beginner: 1, intermediate: 2, advanced: 3 };

/**
 * Réussites qui font changer de palier. `pass` se mesure sur les exercices faciles, où la zone est élargie,
 * `floor` et `hard` sur la vraie zone.
 * Avec les lancers simulés de `TARGET_RATES`, `floor` correspond à 20-26 de moyenne, `pass` à 23-32 et `hard` à 33-40.
 */
export const STEP_RATES: Record<Skill, { pass: number; floor: number; hard: number }> = {
  singles: { pass: 0.75, floor: 0.3, hard: 0.55 },
  doubles: { pass: 0.35, floor: 0.06, hard: 0.12 },
  triples: { pass: 0.45, floor: 0.04, hard: 0.08 },
};

/** Exercices récents qui fixent le palier : assez pour lisser la chance, assez peu pour réagir vite. */
const RECENT_RUNS = 4;
const MIN_DARTS = 45;

export type SkillForm = {
  step: Step;
  /** Réussite récente, null si elle n'est pas encore mesurée. */
  rate: number | null;
  /** Réussite attendue : celle du niveau, ou celle qui ouvre le palier suivant sur les exercices faciles. */
  target: number;
};

const topStep = (skill: Skill) => Math.max(...DRILLS.filter((d) => d.skill === skill).map((d) => d.step)) as Step;

/** Palier et réussite d'une compétence. `sessions` doit être trié du plus récent au plus ancien. */
export function skillForm(skill: Skill, sessions: readonly Session[], level: Level): SkillForm {
  const easy = { hits: 0, darts: 0 };
  const real = { hits: 0, darts: 0 };
  let runs = 0;
  for (const s of sessions) {
    if (runs === RECENT_RUNS) break;
    const drill = s.kind === 'drill' ? getDrill(s.drillId) : undefined;
    if (s.kind !== 'drill' || drill?.skill !== skill) continue;
    const total = drill.counts === 'target' ? real : easy;
    total.hits += s.hits;
    total.darts += s.darts;
    runs += 1;
  }

  const { pass, floor, hard } = STEP_RATES[skill];
  if (real.darts < MIN_DARTS && easy.darts >= MIN_DARTS) {
    const rate = easy.hits / easy.darts;
    return { step: rate >= pass ? 2 : 1, rate, target: pass };
  }
  let step = START_STEPS[level];
  if (real.darts >= MIN_DARTS) {
    const rate = real.hits / real.darts;
    step = rate < floor ? 1 : rate < hard ? 2 : 3;
  }
  return {
    step: Math.min(step, topStep(skill)) as Step,
    rate: skillStats(sessions)[skill]?.rate ?? null,
    target: TARGET_RATES[level][skill],
  };
}

export type SkillForms = Record<Skill, SkillForm>;

export function skillForms(sessions: readonly Session[], level: Level): SkillForms {
  return {
    singles: skillForm('singles', sessions, level),
    doubles: skillForm('doubles', sessions, level),
    triples: skillForm('triples', sessions, level),
  };
}
