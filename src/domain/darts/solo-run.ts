import { drillProgress, getDrill } from './drills';
import type { Dart } from './scoring';
import { replayX01 } from './x01';

/** Partie en solo ou exercice en cours, enregistré à chaque saisie pour pouvoir être repris. */
export type SoloRun = {
  /** Un seul en cours par partie de 501, par exercice, etc. */
  id: string;
  planItemId: string | null;
  /** Les fléchettes d'une partie, ou le nombre de touches de chaque volée d'un exercice. */
  entries: readonly Dart[] | readonly number[];
};

export const x01RunId = (start: number) => `x01-${start}`;
export const drillRunId = (drillId: string) => `drill-${drillId}`;

export type SoloRunInfo = {
  game: { kind: 'x01'; start: number } | { kind: 'drill'; drillId: string };
  title: string;
  /** Où en est le joueur : « 187 », « restants après 24 fléchettes ». */
  value: string;
  caption: string;
  /** Terminé, mais pas encore enregistré. */
  finished: boolean;
};

/** Résumé pour proposer la reprise. null si l'exercice n'existe plus. */
export function describeSoloRun({ id, entries }: SoloRun): SoloRunInfo | null {
  const [kind, ...rest] = id.split('-');
  const name = rest.join('-');
  if (kind === 'x01') {
    const start = Number(name);
    const { remaining, finished } = replayX01(start, entries as readonly Dart[]);
    return {
      game: { kind: 'x01', start },
      title: String(start),
      value: String(remaining),
      caption: `à marquer, après ${entries.length} ${entries.length > 1 ? 'fléchettes' : 'fléchette'}`,
      finished,
    };
  }
  const drill = getDrill(name);
  if (!drill) return null;
  return {
    game: { kind: 'drill', drillId: drill.id },
    title: drill.name,
    value: `${entries.length}/${drill.targets.length}`,
    caption: entries.length > 1 ? 'volées notées' : 'volée notée',
    finished: drillProgress(drill, entries as readonly number[]).done,
  };
}
