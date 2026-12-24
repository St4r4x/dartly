import type { SQLiteDatabase } from 'expo-sqlite';

type Key = 'profile' | 'match' | 'ongoing-match' | 'goal' | 'checkout-step';

/** Lit un réglage enregistré en JSON, null s'il n'existe pas. */
export async function readSetting<T>(db: SQLiteDatabase, key: Key): Promise<T | null> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', key);
  return row ? JSON.parse(row.value) : null;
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
