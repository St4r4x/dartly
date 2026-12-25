import { DARTS_PER_TARGET, type Drill, type DrillProgress, drillProgress, getDrill, type Skill } from './drills';
import { type Dart, dartLabel } from './scoring';

/** Détail d'une session : touches de chaque volée d'un exercice, ou fléchettes d'une partie en solo. */
export type SessionLog = readonly number[] | readonly Dart[];

/**
 * Corrige le nombre de touches d'une volée.
 * null si l'exercice ne se serait pas arrêté là : au Bob's 27, une volée peut éliminer le joueur ou le sauver.
 */
export function correctVolley(
  drill: Drill,
  hits: readonly number[],
  index: number,
  value: number,
): { hits: number[]; progress: DrillProgress } | null {
  const corrected = hits.map((h, i) => (i === index ? value : h));
  const progress = drillProgress(drill, corrected);
  return progress.done && progress.index === corrected.length ? { hits: corrected, progress } : null;
}

export type DrillLog = { drillId: string; hits: readonly number[] };
export type NumberStat = { target: Dart; hits: number; darts: number };

/** Fléchettes récentes prises en compte par numéro. */
const RECENT_DARTS = 60;
/** En dessous, la réussite d'un numéro ne veut encore rien dire. */
export const MIN_NUMBER_DARTS = 9;
/** Poids de la réussite générale dans le classement : une seule bonne série ne suffit pas pour être premier. */
const PRIOR_DARTS = 15;

/** Réussite récente par numéro, du mieux au moins bien réussi. `logs` doit être trié du plus récent au plus ancien. */
export function numberStats(logs: readonly DrillLog[], skill: Skill): NumberStat[] {
  const byTarget = new Map<string, NumberStat>();
  for (const { drillId, hits } of logs) {
    const drill = getDrill(drillId);
    // Une zone élargie entraîne, mais ne mesure rien.
    if (drill?.skill !== skill || drill.counts !== 'target') continue;
    hits.slice(0, drill.targets.length).forEach((h, i) => {
      const target = drill.targets[i];
      const stat = byTarget.get(dartLabel(target)) ?? { target, hits: 0, darts: 0 };
      if (stat.darts >= RECENT_DARTS) return;
      byTarget.set(dartLabel(target), { target, hits: stat.hits + h, darts: stat.darts + DARTS_PER_TARGET });
    });
  }

  const stats = [...byTarget.values()].filter((s) => s.darts >= MIN_NUMBER_DARTS);
  const sum = (value: (s: NumberStat) => number) => stats.reduce((n, s) => n + value(s), 0);
  const overall = sum((s) => s.hits) / sum((s) => s.darts);
  const rank = (s: NumberStat) => (s.hits + PRIOR_DARTS * overall) / (s.darts + PRIOR_DARTS);
  return stats.sort((a, b) => rank(b) - rank(a) || b.darts - a.darts);
}
