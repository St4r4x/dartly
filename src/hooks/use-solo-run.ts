import type { SQLiteDatabase } from 'expo-sqlite';
import { useCallback } from 'react';

import type { SoloRun } from '@/domain/darts/solo-run';
import { clearSoloRun, saveSoloRun } from '@/storage/solo-runs';

import { useKeptList } from './use-kept-list';

/** Saisies d'une partie en solo ou d'un exercice, à partir de `run` s'il est repris. */
export function useSoloRun<T extends SoloRun['entries'][number]>(run: SoloRun) {
  const { id, planItemId } = run;
  return useKeptList<T>(
    run.entries as readonly T[],
    useCallback(
      (db: SQLiteDatabase, entries: readonly T[]) =>
        entries.length > 0
          ? saveSoloRun(db, { id, planItemId, entries: entries as SoloRun['entries'] })
          : clearSoloRun(db, id),
      [id, planItemId],
    ),
  );
}
