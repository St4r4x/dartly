import type { SQLiteDatabase } from 'expo-sqlite';

/** Une clé par partie en solo ou exercice en cours. */
export const SOLO_RUN_PREFIX = 'solo-run:';

type Key = 'profile' | 'language' | 'match' | 'ongoing-match' | 'goal' | 'checkout-step' | 'gestures-seen' | `${typeof SOLO_RUN_PREFIX}${string}`;

/** Lit un réglage enregistré en JSON, null s'il n'existe pas. */
export async function readSetting<T>(db: SQLiteDatabase, key: Key): Promise<T | null> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', key);
  return row ? JSON.parse(row.value) : null;
}

export async function listSettings<T>(db: SQLiteDatabase, prefix: typeof SOLO_RUN_PREFIX): Promise<T[]> {
  const rows = await db.getAllAsync<{ value: string }>(
    'SELECT value FROM settings WHERE substr(key, 1, ?) = ? ORDER BY key',
    prefix.length,
    prefix,
  );
  return rows.map((row) => JSON.parse(row.value));
}

export async function writeSetting(db: SQLiteDatabase, key: Key, value: unknown): Promise<void> {
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value',
    key,
    JSON.stringify(value),
  );
}

export async function deleteSetting(db: SQLiteDatabase, key: Key): Promise<void> {
  await db.runAsync('DELETE FROM settings WHERE key = ?', key);
}
