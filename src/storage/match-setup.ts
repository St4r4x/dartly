import type { SQLiteDatabase } from 'expo-sqlite';

import type { CricketOptions } from '@/domain/darts/cricket';

import { readSetting, writeSetting } from './settings';

/** Réglages de la dernière partie à plusieurs, proposés à la suivante. */
export type SavedMatchSetup = {
  opponents: string[];
  legsToWin: number;
  start: number;
  cricket: CricketOptions;
};

const DEFAULT_SETUP: SavedMatchSetup = {
  opponents: [''],
  legsToWin: 1,
  start: 501,
  cricket: { scoring: 'cut-throat', order: 'bull-last' },
};

export async function getMatchSetup(db: SQLiteDatabase): Promise<SavedMatchSetup> {
  return { ...DEFAULT_SETUP, ...(await readSetting<Partial<SavedMatchSetup>>(db, 'match')) };
}

export async function saveMatchSetup(db: SQLiteDatabase, setup: SavedMatchSetup): Promise<void> {
  await writeSetting(db, 'match', setup);
}
