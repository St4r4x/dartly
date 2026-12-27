import { type Drill, DRILLS, getDrill, type Skill, type Step } from '../darts/drills';
import type { Session } from '../darts/sessions';
import type { Texts } from '../i18n';
import type { Goal } from './goal';
import type { Level } from './level';
import { type SkillForms, STEP_RATES } from './steps';

export type PlanItem = {
  id: string;
  kind: 'drill' | 'x01' | 'throw';
  drillId?: string;
  minutes: number;
  /** Le joueur a choisi de ne pas le faire. */
  skipped?: boolean;
};

export type PlanSession = { id: string; focus: Skill; items: PlanItem[] };

/** Pourquoi une semaine est construite ainsi, et le palier de la compétence mise en avant. */
export type PlanReason = { skill: Skill; step: Step } & (
  | { kind: 'goal' | 'average' }
  | { kind: 'unknown'; missing: Skill[] }
  | { kind: 'reached' | 'weakest'; rate: number; target: number }
);

/** Aucun texte n'est enregistré : il s'écrit à l'affichage, dans la langue du moment. */
export type Plan = {
  /** Lundi de la semaine, au format AAAA-MM-JJ (heure locale). */
  weekStart: string;
  /** Absent des programmes d'avant la version anglaise. */
  reason?: PlanReason;
  sessions: PlanSession[];
  /** Paliers au moment de construire la semaine. Absents des programmes d'avant les paliers. */
  steps?: Record<Skill, Step>;
};

const SKILLS: Skill[] = ['doubles', 'triples', 'singles'];
/** Un débutant commence par toucher le bon numéro. */
const BEGINNER_SKILLS: Skill[] = ['singles', 'triples', 'doubles'];

/** Compétences de la plus en retard à la plus avancée. Celles jamais mesurées passent en premier. */
export function rankWeaknesses(forms: SkillForms, level: Level): Skill[] {
  const progress = (skill: Skill) => (forms[skill].rate ?? 0) / forms[skill].target;
  return [...(level === 'beginner' ? BEGINNER_SKILLS : SKILLS)].sort((a, b) => progress(a) - progress(b));
}

/** Exercices proposés à un palier : les siens d'abord, puis ceux du palier d'en dessous pour souffler. */
function drillsAt(skill: Skill, step: Step) {
  const drills = DRILLS.filter((d) => d.skill === skill);
  return [...drills.filter((d) => d.step === step), ...drills.filter((d) => d.step === step - 1)];
}

/** Exercices qui font travailler une compétence au palier du joueur, dans l'ordre où les proposer. */
function drillsFor(skill: Skill, forms: SkillForms, goal: Goal | null) {
  const { step } = forms[skill];
  const options = drillsAt(skill, step);
  // Les exercices faciles ne mesurent rien : un objectif sur cette compétence a aussi besoin de la vraie zone.
  if (step === 1 && goal?.metric === skill) options.splice(1, Infinity, drillsAt(skill, 2)[0]);
  return options;
}

const stepsOf = (forms: SkillForms): Record<Skill, Step> => ({
  singles: forms.singles.step,
  doubles: forms.doubles.step,
  triples: forms.triples.step,
});

/** Vrai si le joueur a changé de palier depuis la construction de la semaine, ou si elle date d'une ancienne version. */
export function isOutdated(plan: Plan, forms: SkillForms): boolean {
  return !plan.reason || SKILLS.some((skill) => plan.steps?.[skill] !== forms[skill].step);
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

/** Compétence à travailler d'abord : celle de l'objectif, sinon la plus en retard. */
function mainSkill(forms: SkillForms, goal: Goal | null, level: Level): Skill {
  return goal ? goalSkill(goal) : rankWeaknesses(forms, level)[0];
}

/**
 * Exercice conseillé en dehors du programme : celui que le joueur n'a pas fait depuis le plus longtemps.
 * `sessions` doit être trié du plus récent au plus ancien.
 */
export function adviseDrill(forms: SkillForms, goal: Goal | null, level: Level, sessions: readonly Session[]): Drill {
  const lastPlayed = (drill: Drill) => {
    const at = sessions.findIndex((s) => s.kind === 'drill' && s.drillId === drill.id);
    return at === -1 ? Infinity : at;
  };
  return drillsFor(mainSkill(forms, goal, level), forms, goal).reduce((best, drill) => (lastPlayed(drill) > lastPlayed(best) ? drill : best));
}

export function generatePlan({
  forms,
  goal = null,
  level,
  sessionsPerWeek,
  weekStart,
  planId,
  canFilm,
}: {
  forms: SkillForms;
  goal?: Goal | null;
  level: Level;
  sessionsPerWeek: number;
  weekStart: string;
  /** Préfixe des identifiants. Il doit changer si la semaine est refaite, pour repartir de zéro. */
  planId: string;
  /** Faux là où l'analyse vidéo n'existe pas, comme dans un navigateur. */
  canFilm: boolean;
}): Plan {
  const weaknesses = rankWeaknesses(forms, level);
  const main = mainSkill(forms, goal, level);
  const second = weaknesses.find((skill) => skill !== main)!;
  // L'objectif prend deux séances sur trois. Sans objectif, le point faible revient une séance sur deux.
  const focusOf = (i: number) => (goal ? i % 3 !== 2 : i % 2 === 0) ? main : second;

  const usedPerSkill: Record<Skill, number> = { singles: 0, doubles: 0, triples: 0 };
  const nextDrill = (skill: Skill) => {
    const options = drillsFor(skill, forms, goal);
    return options[usedPerSkill[skill]++ % options.length];
  };

  const sessions = Array.from({ length: sessionsPerWeek }, (_, i): PlanSession => {
    const focus = focusOf(i);
    const id = `${planId}-s${i + 1}`;
    const items: Omit<PlanItem, 'id'>[] = [];
    const addDrill = (drillId: string) => {
      const drill = getDrill(drillId)!;
      items.push({ kind: 'drill', drillId, minutes: drill.minutes });
    };

    if (focus !== 'singles') addDrill(forms.singles.step === 1 ? 'half-clock' : 'clock');
    addDrill(nextDrill(focus).id);
    if (focus === 'singles') addDrill(nextDrill(second === 'singles' ? main : second).id);
    if (i === 0 && canFilm) items.push({ kind: 'throw', minutes: 5 });
    items.push({ kind: 'x01', minutes: 10 });

    return {
      id,
      focus,
      items: items.map((item, n) => ({ ...item, id: `${id}-${n + 1}` })),
    };
  });

  return {
    weekStart,
    reason: reasonFor(forms, goal, main),
    sessions,
    steps: stepsOf(forms),
  };
}

function reasonFor(forms: SkillForms, goal: Goal | null, skill: Skill): PlanReason {
  const { step, rate, target } = forms[skill];
  if (goal) return { kind: goal.metric === 'average' ? 'average' : 'goal', skill, step };
  const missing = SKILLS.filter((s) => forms[s].rate === null);
  if (missing.length > 0) return { kind: 'unknown', skill, step, missing };
  return { kind: rate! >= target ? 'reached' : 'weakest', skill, step, rate: rate!, target };
}

/** « Priorité aux doubles : 7 % de réussite pour 14 % visés. Doubles, palier moyen : à 12 %, tu passes au suivant. » */
export function describeReason(reason: PlanReason, t: Texts): string {
  return `${whyText(reason, t)} ${stepText(reason, t)}`;
}

function whyText(reason: PlanReason, t: Texts): string {
  const texts = t.plan.reason;
  switch (reason.kind) {
    case 'goal':
    case 'average':
      return texts[reason.kind](reason.skill);
    case 'unknown':
      return texts.unknown(reason.missing);
    case 'reached':
    case 'weakest':
      return texts[reason.kind](reason.skill, reason.rate, reason.target);
  }
}

function stepText({ skill, step }: PlanReason, t: Texts): string {
  const { pass, hard } = STEP_RATES[skill];
  const isLast = !DRILLS.some((d) => d.skill === skill && d.step > step);
  return `${t.plan.step(skill, step)}${isLast ? '' : t.plan.nextStep(step === 1 ? pass : hard, step === 1)}.`;
}

/** Nom d'un élément. Un exercice retiré de l'app garde un nom générique. */
export function itemTitle(item: PlanItem, t: Texts): string {
  if (item.kind === 'x01') return t.plan.game;
  if (item.kind === 'throw') return t.plan.film;
  const drill = getDrill(item.drillId!);
  return drill ? t.drills[drill.id].name : t.drill;
}

/** Vrai si l'élément n'est plus à faire : joué ou passé. */
export const isSettled = (item: PlanItem, doneItemIds: ReadonlySet<string>): boolean =>
  doneItemIds.has(item.id) || item.skipped === true;

export const isStarted = (session: PlanSession, doneItemIds: ReadonlySet<string>): boolean =>
  session.items.some((item) => isSettled(item, doneItemIds));

/** Remplace les séances pas encore commencées par celles d'un nouveau programme. Les autres gardent leur place. */
export function keepStarted(plan: Plan, fresh: Plan, doneItemIds: ReadonlySet<string>): Plan {
  const kept = plan.sessions.map((session, at) => ({ session, at })).filter((s) => isStarted(s.session, doneItemIds));
  const others = fresh.sessions.map((session, at) => ({ session, at })).filter((s) => !kept.some((k) => k.at === s.at));
  const missing = Math.max(0, fresh.sessions.length - kept.length);
  const sessions = [...kept, ...others.slice(0, missing)].sort((a, b) => a.at - b.at);
  return { ...fresh, sessions: sessions.map(({ session }) => session) };
}

/** Marque un élément comme passé : la séance peut continuer sans lui. `skipped` à faux le remet au programme. */
export function skipItem(plan: Plan, itemId: string, skipped = true): Plan {
  const skip = (item: PlanItem) => (item.id === itemId ? { ...item, skipped } : item);
  return { ...plan, sessions: plan.sessions.map((s) => ({ ...s, items: s.items.map(skip) })) };
}

/** Première séance qui contient encore un élément à faire. */
export function nextSession(plan: Plan, doneItemIds: ReadonlySet<string>): PlanSession | null {
  return plan.sessions.find((s) => s.items.some((i) => !isSettled(i, doneItemIds))) ?? null;
}

/**
 * Élément à enchaîner après `itemId` dans la même séance : le suivant, ou un plus tôt laissé de côté.
 * Filmer se prépare : l'app ne l'enchaîne pas. null s'il ne reste rien.
 */
export function nextInSession(plan: Plan, doneItemIds: ReadonlySet<string>, itemId: string): PlanItem | null {
  const items = plan.sessions.find((s) => s.items.some((i) => i.id === itemId))?.items ?? [];
  const at = items.findIndex((i) => i.id === itemId);
  const others = [...items.slice(at + 1), ...items.slice(0, Math.max(0, at))];
  return others.find((i) => i.kind !== 'throw' && !isSettled(i, doneItemIds)) ?? null;
}

/** Lundi de la semaine de `date`, en heure locale. */
export function weekStartOf(date: Date): string {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${monday.getFullYear()}-${pad(monday.getMonth() + 1)}-${pad(monday.getDate())}`;
}
