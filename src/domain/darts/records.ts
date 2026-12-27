import type { Drill } from './drills';
import type { DrillSession, Session } from './sessions';

/** Ce que le joueur a déjà fait sur un exercice. `history` doit être trié du plus récent au plus ancien. */
export function drillHistory(drill: Drill, history: readonly Session[]): { runs: number; last: DrillSession | null } {
  const runs = history.filter((s): s is DrillSession => s.kind === 'drill' && s.drillId === drill.id);
  return { runs: runs.length, last: runs[0] ?? null };
}

export type SoloRecord = { games: number; bestAverage: number; fewestDarts: number };

/** Bilan des parties en solo depuis un score de départ. null tant qu'il n'y en a pas. */
export function soloRecord(start: number, history: readonly Session[]): SoloRecord | null {
  const games = history.filter((s) => s.kind === 'x01' && s.start === start && !s.match);
  if (games.length === 0) return null;
  return {
    games: games.length,
    bestAverage: Math.max(...games.map((s) => (s.kind === 'x01' ? s.average : 0))),
    fewestDarts: Math.min(...games.map((s) => s.darts)),
  };
}
