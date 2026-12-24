import type { SQLiteDatabase } from 'expo-sqlite';

/** Réglages de la dernière partie à plusieurs, proposés à la suivante. */
export type SavedMatchSetup = { start: number; legsToWin: number; opponents: string[] };

const DEFAULT_SETUP: SavedMatchSetup = { start: 501, legsToWin: 1, opponents: [''] };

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
