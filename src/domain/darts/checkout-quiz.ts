import { suggestCheckout } from './checkout';
import type { Step } from './drills';
import { type Dart, dartScore } from './scoring';

/** Sorties demandées à chaque palier, bornes comprises. */
export const QUIZ_RANGES: Record<Step, readonly [from: number, to: number]> = { 1: [2, 60], 2: [61, 100], 3: [101, 170] };
export const ROUND_LENGTH = 10;

/** Nombres sous 170 qui ne se finissent pas en trois fléchettes. */
const IMPOSSIBLE = [159, 162, 163, 165, 166, 168, 169];

export function quizScores(step: Step): number[] {
  const [from, to] = QUIZ_RANGES[step];
  return Array.from({ length: to - from + 1 }, (_, i) => from + i).filter((n) => !IMPOSSIBLE.includes(n));
}

/**
 * - `best` : fini sur un double, avec le moins de fléchettes possible ;
 * - `longer` : fini sur un double, mais plus court existait ;
 * - `skipped` : sans réponse ;
 * - `no-double` : à zéro, mais pas sur un double ;
 * - `too-much` : trop de points, ou il ne reste que 1 ;
 * - `short` : il reste des points.
 */
export type Verdict = 'best' | 'longer' | 'skipped' | 'no-double' | 'too-much' | 'short';

export const isFound = (verdict: Verdict) => verdict === 'best' || verdict === 'longer';

export type Correction = {
  verdict: Verdict;
  /** Chemin conseillé. */
  route: Dart[];
  /** Points restants après la réponse, négatif si elle dépasse. */
  left: number;
};

/** Corrige un chemin : n'importe quelle sortie valable est acceptée, pas seulement celle conseillée. */
export function correctCheckout(score: number, darts: readonly Dart[]): Correction {
  const route = suggestCheckout(score, 3)!;
  const left = score - darts.reduce((n, d) => n + dartScore(d), 0);
  const verdict = (): Verdict => {
    if (darts.length === 0) return 'skipped';
    if (left === 0) return darts.at(-1)!.multiplier !== 2 ? 'no-double' : darts.length === route.length ? 'best' : 'longer';
    return left < 2 ? 'too-much' : 'short';
  };
  return { verdict: verdict(), route, left };
}

/** Mémoire d'une sortie. Plus `box` est haut, plus elle est connue et plus elle revient tard. */
export type Review = { score: number; box: number; dueAt: string };

/** Jours avant de redemander une sortie, selon sa boîte. */
const INTERVALS = [0, 1, 3, 10, 30];
const DAY_MS = 86_400_000;
/** À partir de cette boîte, la sortie compte comme connue. */
const KNOWN_BOX = 2;

/** Range une sortie après une réponse. `previous` est absent la première fois qu'on la demande. */
export function reviewAfter(previous: Review | undefined, score: number, verdict: Verdict, now: Date): Review {
  const nextBox = () => {
    if (!isFound(verdict)) return 0;
    if (verdict === 'longer') return 1;
    // Trouvée la première fois : elle est déjà connue.
    if (!previous) return KNOWN_BOX;
    // Redemandée en avance, elle ne prouve rien de plus : enchaîner les séries ne la fait pas monter.
    const early = previous.dueAt > now.toISOString();
    return early ? previous.box : Math.min(previous.box + 1, INTERVALS.length - 1);
  };
  const box = nextBox();
  return { score, box, dueAt: new Date(now.getTime() + INTERVALS[box] * DAY_MS).toISOString() };
}

export function knownCount(step: Step, reviews: readonly Review[]): { known: number; total: number } {
  const scores = new Set(quizScores(step));
  return { known: reviews.filter((r) => scores.has(r.score) && r.box >= KNOWN_BOX).length, total: scores.size };
}

/** Part d'une série réservée aux sorties à revoir, pour en découvrir aussi de nouvelles. */
const MAX_DUE = 7;

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Dix sorties d'un palier : celles à revoir d'abord, les moins connues en tête, puis des nouvelles. */
export function pickRound(step: Step, reviews: readonly Review[], now: Date, random = Math.random): number[] {
  const byScore = new Map(reviews.map((r) => [r.score, r]));
  const scores = shuffle(quizScores(step), random);
  const fresh = scores.filter((s) => !byScore.has(s));
  const seen = scores.flatMap((s) => byScore.get(s) ?? []).sort((a, b) => a.box - b.box || a.dueAt.localeCompare(b.dueAt));
  const due = seen.filter((r) => r.dueAt <= now.toISOString()).map((r) => r.score);
  const later = seen.filter((r) => r.dueAt > now.toISOString()).map((r) => r.score);
  const ordered = [...due.slice(0, MAX_DUE), ...fresh, ...due.slice(MAX_DUE), ...later];
  return shuffle(ordered.slice(0, ROUND_LENGTH), random);
}

export type Round = {
  /** Sorties à demander, la prochaine en tête. */
  queue: readonly number[];
  /** Première réponse à chaque sortie, dans l'ordre. */
  firstTries: readonly { score: number; found: boolean }[];
};

/** Nombre d'autres sorties avant de redemander celle qui vient d'être ratée. */
const RETRY_AFTER = 3;

export const startRound = (scores: readonly number[]): Round => ({ queue: scores, firstTries: [] });

/** Vrai si la sortie en tête a déjà été ratée dans la série. */
export const isRetry = ({ queue, firstTries }: Round) => firstTries.some((t) => t.score === queue[0]);

/** Passe à la suite. Une sortie ratée revient une fois, un peu plus loin. */
export function advanceRound(round: Round, found: boolean): Round {
  const [score, ...rest] = round.queue;
  if (isRetry(round)) return { ...round, queue: rest };
  return {
    queue: found ? rest : [...rest.slice(0, RETRY_AFTER), score, ...rest.slice(RETRY_AFTER)],
    firstTries: [...round.firstTries, { score, found }],
  };
}
