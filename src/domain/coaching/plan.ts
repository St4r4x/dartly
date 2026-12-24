import { DRILLS, getDrill, type Skill, SKILL_LABELS } from '../darts/drills';
import type { SkillStats } from '../darts/sessions';
import type { Goal } from './goal';
import { type Level, TARGET_RATES } from './level';

export type PlanItem = {
  id: string;
  kind: 'drill' | 'x01' | 'throw';
  drillId?: string;
  title: string;
  minutes: number;
};

export type PlanSession = { id: string; title: string; focus: Skill; items: PlanItem[] };

export type Plan = {
  /** Lundi de la semaine, au format AAAA-MM-JJ (heure locale). */
  weekStart: string;
  /** Pourquoi cette semaine est construite ainsi. */
  rationale: string;
  sessions: PlanSession[];
};

const SKILLS: Skill[] = ['doubles', 'triples', 'singles'];

/** Compétences de la plus en retard à la plus avancée. Celles jamais mesurées passent en premier. */
export function rankWeaknesses(stats: SkillStats, level: Level): Skill[] {
  const progress = (skill: Skill) => {
    const stat = stats[skill];
    return stat ? stat.rate / TARGET_RATES[level][skill] : 0;
  };
  return [...SKILLS].sort((a, b) => progress(a) - progress(b));
}

/**
 * Sous cette moyenne visée, toucher le bon numéro rapporte plus que chercher les triples :
 * deux 20 simples par volée font 40 points. Repère de départ, à ajuster avec l'usage.
 */
const SINGLES_AVERAGE = 40;

/** Compétence qui fait le plus avancer vers l'objectif. */
export function goalSkill({ metric, target }: Pick<Goal, 'metric' | 'target'>): Skill {
  if (metric !== 'average') return metric;
  return target <= SINGLES_AVERAGE ? 'singles' : 'triples';
}

export function generatePlan({
  stats,
  goal = null,
  level,
  sessionsPerWeek,
  weekStart,
  planId,
}: {
  stats: SkillStats;
  goal?: Goal | null;
  level: Level;
  sessionsPerWeek: number;
  weekStart: string;
  /** Préfixe des identifiants. Il doit changer si la semaine est refaite, pour repartir de zéro. */
  planId: string;
}): Plan {
  const weaknesses = rankWeaknesses(stats, level);
  const main = goal ? goalSkill(goal) : weaknesses[0];
  const second = weaknesses.find((skill) => skill !== main)!;
  // L'objectif prend deux séances sur trois. Sans objectif, le point faible revient une séance sur deux.
  const focusOf = (i: number) => (goal ? i % 3 !== 2 : i % 2 === 0) ? main : second;

  const usedPerSkill: Record<Skill, number> = { singles: 0, doubles: 0, triples: 0 };
  const nextDrill = (skill: Skill) => {
    const options = DRILLS.filter((d) => d.skill === skill);
    return options[usedPerSkill[skill]++ % options.length];
  };

  const sessions = Array.from({ length: sessionsPerWeek }, (_, i): PlanSession => {
    const focus = focusOf(i);
    const id = `${planId}-s${i + 1}`;
    const items: Omit<PlanItem, 'id'>[] = [];
    const addDrill = (drillId: string) => {
      const drill = getDrill(drillId)!;
      items.push({ kind: 'drill', drillId, title: drill.name, minutes: drill.minutes });
    };

    if (focus !== 'singles') addDrill('clock');
    addDrill(nextDrill(focus).id);
    if (focus === 'singles') addDrill(nextDrill(second === 'singles' ? main : second).id);
    if (i === 0) items.push({ kind: 'throw', title: 'Filmer 3 lancers', minutes: 5 });
    items.push({ kind: 'x01', title: 'Une partie de 501', minutes: 10 });

    return {
      id,
      title: `Séance ${i + 1}`,
      focus,
      items: items.map((item, n) => ({ ...item, id: `${id}-${n + 1}` })),
    };
  });

  return {
    weekStart,
    rationale: goal ? goalRationale(goal) : rationale(stats, level, main),
    sessions,
  };
}

function goalRationale(goal: Goal): string {
  const names = SKILL_LABELS[goalSkill(goal)].toLowerCase();
  const why = goal.metric === 'average' ? ', ce qui fait le plus monter ta moyenne' : '';
  return `Tes séances travaillent d’abord les ${names}${why}.`;
}

function rationale(stats: SkillStats, level: Level, weakest: Skill): string {
  const unknown = SKILLS.filter((s) => !stats[s]);
  if (unknown.length > 0) {
    const names = unknown.map((s) => SKILL_LABELS[s].toLowerCase()).join(', ');
    return `Semaine de repérage : il me manque encore des mesures (${names}).`;
  }
  const actual = Math.round(stats[weakest]!.rate * 100);
  const target = Math.round(TARGET_RATES[level][weakest] * 100);
  const name = SKILL_LABELS[weakest];
  return actual >= target
    ? `Tous tes objectifs sont atteints. ${name} reste la plus petite marge : ${actual} % pour ${target} % visés.`
    : `Priorité aux ${name.toLowerCase()} : ${actual} % de réussite pour ${target} % visés.`;
}

/** Remplace les séances pas encore commencées par celles d'un nouveau programme. */
export function keepStarted(plan: Plan, fresh: Plan, doneItemIds: ReadonlySet<string>): Plan {
  const started = plan.sessions.filter((s) => s.items.some((i) => doneItemIds.has(i.id)));
  const sessions = [...started, ...fresh.sessions.slice(started.length)];
  return { ...fresh, sessions: sessions.map((s, i) => ({ ...s, title: `Séance ${i + 1}` })) };
}

/** Première séance qui contient encore un élément à faire. */
export function nextSession(plan: Plan, doneItemIds: ReadonlySet<string>): PlanSession | null {
  return plan.sessions.find((s) => s.items.some((i) => !doneItemIds.has(i.id))) ?? null;
}

/** Lundi de la semaine de `date`, en heure locale. */
export function weekStartOf(date: Date): string {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${monday.getFullYear()}-${pad(monday.getMonth() + 1)}-${pad(monday.getDate())}`;
}
