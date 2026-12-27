import type { SQLiteDatabase } from 'expo-sqlite';

import type { SoloRun } from '@/domain/darts/solo-run';

import type { Restore } from './removal';
import { deleteSetting, listSettings, readSetting, SOLO_RUN_PREFIX, writeSetting } from './settings';

export function getSoloRun(db: SQLiteDatabase, id: string): Promise<SoloRun | null> {
  return readSetting<SoloRun>(db, `${SOLO_RUN_PREFIX}${id}`);
}

export function listSoloRuns(db: SQLiteDatabase): Promise<SoloRun[]> {
  return listSettings<SoloRun>(db, SOLO_RUN_PREFIX);
}

export async function saveSoloRun(db: SQLiteDatabase, run: SoloRun): Promise<void> {
  await writeSetting(db, `${SOLO_RUN_PREFIX}${run.id}`, run);
}

/** Abandonne une partie en solo ou un exercice en cours. */
export async function dropSoloRun(db: SQLiteDatabase, run: SoloRun): Promise<Restore> {
  await clearSoloRun(db, run.id);
  return () => saveSoloRun(db, run);
}

export async function clearSoloRun(db: SQLiteDatabase, id: string): Promise<void> {
  await deleteSetting(db, `${SOLO_RUN_PREFIX}${id}`);
}
