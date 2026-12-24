import type { SQLiteDatabase } from 'expo-sqlite';

import type { Level } from '@/domain/coaching/level';
import type { Hand } from '@/domain/throw/types';

import { readSetting, writeSetting } from './settings';

export type Profile = { hand: Hand; level: Level; sessionsPerWeek: number };

export const DEFAULT_PROFILE: Profile = { hand: 'right', level: 'intermediate', sessionsPerWeek: 3 };

/** `saved` est faux tant que le joueur n'a rien réglé lui-même. */
export async function getProfile(db: SQLiteDatabase): Promise<{ profile: Profile; saved: boolean }> {
  const saved = await readSetting<Partial<Profile>>(db, 'profile');
  return { profile: { ...DEFAULT_PROFILE, ...saved }, saved: saved !== null };
}

export async function saveProfile(db: SQLiteDatabase, profile: Profile): Promise<void> {
  await writeSetting(db, 'profile', profile);
}
