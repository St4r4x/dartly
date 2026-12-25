import { SKILL_LABELS } from '../darts/drills';
import { type Metric, recentAverage, type Session, skillStat } from '../darts/sessions';
import { decimal, percent } from '../format';
import { type Level, TARGET_RATES } from './level';

export type Goal = {
  metric: Metric;
  /** Moyenne en points, ou réussite de 0 à 1. */
  target: number;
  /** Niveau au moment de fixer l'objectif, null s'il n'était pas encore mesuré. */
  start: number | null;
  startedAt: string;
};

const TARGET_AVERAGES: Record<Level, number> = { beginner: 30, intermediate: 45, advanced: 60 };
const MAX_TARGETS: Record<Metric, number> = { average: 100, doubles: 0.6, triples: 0.6, singles: 0.95 };

/** Preuves demandées depuis le début de l'objectif : une seule bonne partie ne suffit pas. */
const MIN_GAMES = 3;
const MIN_DARTS = 90;

/** Écart entre deux cibles, en points ou en pourcentage. Passer de 10 à 15 % aux doubles serait déjà un bond. */
const STEPS: Record<Metric, number> = { average: 5, singles: 5, doubles: 2, triples: 2 };
const unit = (metric: Metric) => (metric === 'average' ? 1 : 100);

/** Niveau actuel, null si rien n'est mesuré. `sessions` doit être trié du plus récent au plus ancien. */
export function currentValue(sessions: readonly Session[], metric: Metric): number | null {
  return metric === 'average' ? recentAverage(sessions) : (skillStat(sessions, metric)?.rate ?? null);
}

/** Cibles possibles, toutes au-dessus du niveau actuel. */
export function targetOptions(metric: Metric, current: number | null): number[] {
  const scale = unit(metric);
  const max = Math.round(MAX_TARGETS[metric] * scale);
  const step = STEPS[metric];
  const first = Math.floor(((current ?? 0) * scale) / step + 1e-9) + 1;
  const options = [];
  for (let value = first * step; value <= max; value += step) options.push(value / scale);
  return options;
}

/** Cible proposée : la première qui demande un vrai progrès, ou celle du niveau déclaré si rien n'est mesuré. */
export function suggestTarget(metric: Metric, current: number | null, level: Level): number | null {
  const options = targetOptions(metric, current);
  const wanted =
    current !== null
      ? current + 2 / unit(metric)
      : metric === 'average'
        ? TARGET_AVERAGES[level]
        : TARGET_RATES[level][metric];
  // Une réussite se compare à l'arrondi près : 0,35 et 35 / 100 sont la même cible.
  return options.find((o) => o >= wanted - 1e-9) ?? options.at(-1) ?? null;
}

export type GoalProgress = {
  start: number | null;
  current: number | null;
  /** Chemin parcouru entre le départ et la cible, de 0 à 1. */
  ratio: number;
  reached: boolean;
};

export function goalProgress(goal: Goal, sessions: readonly Session[]): GoalProgress {
  const since = sessions.filter((s) => s.finishedAt >= goal.startedAt);
  const current = currentValue(sessions, goal.metric);
  // Objectif fixé avant toute mesure : la première sert de départ.
  const start = goal.start ?? firstValue(since, goal.metric);
  const reached = wasReached(goal, sessions, since);
  const ratio =
    current === null || start === null
      ? 0
      : start >= goal.target
        ? 1
        : Math.min(1, Math.max(0, (current - start) / (goal.target - start)));
  return { start, current, ratio: reached ? 1 : ratio, reached };
}

/** Valeur de la toute première mesure, null s'il n'y en a pas. */
function firstValue(since: readonly Session[], metric: Metric): number | null {
  if (currentValue(since, metric) === null) return null;
  const first = since.findLastIndex((session) => currentValue([session], metric) !== null);
  return currentValue(since.slice(first), metric);
}

/** Vrai si l'objectif a été atteint un jour, même si les parties suivantes sont moins bonnes. */
function wasReached({ metric, target }: Goal, sessions: readonly Session[], since: readonly Session[]): boolean {
  for (let i = 0; i < since.length; i++) {
    // En remontant le temps, il y a de moins en moins de preuves : inutile de continuer.
    if (!hasProof(since.slice(i), metric)) return false;
    if (currentValue(sessions.slice(i), metric)! >= target) return true;
  }
  return false;
}

function hasProof(since: readonly Session[], metric: Metric): boolean {
  if (metric !== 'average') return (skillStat(since, metric)?.darts ?? 0) >= MIN_DARTS;
  let games = 0;
  return since.some((s) => s.kind === 'x01' && ++games >= MIN_GAMES);
}

/** Fixe un objectif. Changer seulement la cible d'un objectif en cours garde son point de départ. */
export function setGoal(
  previous: Goal | null,
  { metric, target }: { metric: Metric; target: number },
  sessions: readonly Session[],
  now: Date,
): Goal {
  if (previous?.metric === metric && !goalProgress(previous, sessions).reached) return { ...previous, target };
  return { metric, target, start: currentValue(sessions, metric), startedAt: now.toISOString() };
}

export function formatMetric(metric: Metric, value: number): string {
  return metric === 'average' ? decimal(value, Number.isInteger(value) ? 0 : 1) : percent(value);
}

/** « 50 de moyenne », « 25 % aux doubles ». */
export function describeGoal({ metric, target }: Pick<Goal, 'metric' | 'target'>): string {
  const value = formatMetric(metric, target);
  return metric === 'average' ? `${value} de moyenne` : `${value} aux ${SKILL_LABELS[metric].toLowerCase()}`;
}
