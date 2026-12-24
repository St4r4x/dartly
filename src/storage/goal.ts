import type { SQLiteDatabase } from 'expo-sqlite';

import type { Goal } from '@/domain/coaching/goal';

import { deleteSetting, readSetting, writeSetting } from './settings';

export function getGoal(db: SQLiteDatabase): Promise<Goal | null> {
  return readSetting<Goal>(db, 'goal');
}

export async function saveGoal(db: SQLiteDatabase, goal: Goal): Promise<void> {
  await writeSetting(db, 'goal', goal);
}

export async function clearGoal(db: SQLiteDatabase): Promise<void> {
  await deleteSetting(db, 'goal');
}
