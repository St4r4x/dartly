import type { SQLiteDatabase } from 'expo-sqlite';

import type { Level } from '@/domain/coaching/plan';
import type { Hand } from '@/domain/throw/types';

export type Profile = { hand: Hand; level: Level; sessionsPerWeek: number };

export const DEFAULT_PROFILE: Profile = { hand: 'right', level: 'intermediate', sessionsPerWeek: 3 };

/** `saved` est faux tant que le joueur n'a rien réglé lui-même. */
export async function getProfile(db: SQLiteDatabase): Promise<{ profile: Profile; saved: boolean }> {
  const row = await db.getFirstAsync<{ value: string }>("SELECT value FROM settings WHERE key = 'profile'");
  return row
    ? { profile: { ...DEFAULT_PROFILE, ...JSON.parse(row.value) }, saved: true }
    : { profile: DEFAULT_PROFILE, saved: false };
}

export async function saveProfile(db: SQLiteDatabase, profile: Profile): Promise<void> {
  await db.runAsync(
    "INSERT INTO settings (key, value) VALUES ('profile', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value",
    JSON.stringify(profile),
  );
}
