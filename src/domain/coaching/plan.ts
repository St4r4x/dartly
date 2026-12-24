import { DRILLS, getDrill, type Skill, SKILL_LABELS } from '../darts/drills';
import type { SkillStats } from '../darts/sessions';

export type Level = 'beginner' | 'intermediate' | 'advanced';

export const LEVEL_LABELS: Record<Level, string> = {
  beginner: 'Débutant',
  intermediate: 'Intermédiaire',
  advanced: 'Confirmé',
};

/** Réussite visée par niveau. Valeurs de départ, à ajuster avec l'usage. */
export const TARGET_RATES: Record<Level, Record<Skill, number>> = {
  beginner: { singles: 0.35, doubles: 0.1, triples: 0.08 },
  intermediate: { singles: 0.55, doubles: 0.22, triples: 0.17 },
  advanced: { singles: 0.75, doubles: 0.35, triples: 0.3 },
};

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

export function generatePlan({
  stats,
  level,
  sessionsPerWeek,
  weekStart,
  planId,
}: {
  stats: SkillStats;
  level: Level;
  sessionsPerWeek: number;
  weekStart: string;
  /** Préfixe des identifiants. Il doit changer si la semaine est refaite, pour repartir de zéro. */
  planId: string;
}): Plan {
  const [weakest, second] = rankWeaknesses(stats, level);
  // Le point faible revient une séance sur deux. L'autre alterne.
  const focusOf = (i: number) => (i % 2 === 0 ? weakest : second);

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
    if (focus === 'singles') addDrill(nextDrill(second === 'singles' ? weakest : second).id);
    if (i === 0) items.push({ kind: 'throw', title: 'Filmer 3 lancers', minutes: 5 });
    items.push({ kind: 'x01', title: 'Une partie de 501', minutes: 10 });

    return {
      id,
      title: `Séance ${i + 1}`,
      focus,
      items: items.map((item, n) => ({ ...item, id: `${id}-${n + 1}` })),
    };
  });

  return { weekStart, rationale: rationale(stats, level, weakest), sessions };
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
