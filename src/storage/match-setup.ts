import type { SQLiteDatabase } from 'expo-sqlite';

import type { CricketOptions } from '@/domain/darts/cricket';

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
  const row = await db.getFirstAsync<{ value: string }>("SELECT value FROM settings WHERE key = 'match'");
  return row ? { ...DEFAULT_SETUP, ...JSON.parse(row.value) } : DEFAULT_SETUP;
}

export async function saveMatchSetup(db: SQLiteDatabase, setup: SavedMatchSetup): Promise<void> {
  await db.runAsync(
    "INSERT INTO settings (key, value) VALUES ('match', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value",
    JSON.stringify(setup),
  );
}
