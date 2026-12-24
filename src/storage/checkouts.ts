import type { SQLiteDatabase } from 'expo-sqlite';

import { START_STEPS } from '@/domain/coaching/steps';
import type { Review } from '@/domain/darts/checkout-quiz';
import type { Step } from '@/domain/darts/drills';

import { getProfile } from './profile';
import { readSetting, writeSetting } from './settings';

export function listCheckoutReviews(db: SQLiteDatabase): Promise<Review[]> {
  return db.getAllAsync<Review>('SELECT score, box, due_at AS dueAt FROM checkout_reviews');
}

export async function saveCheckoutReview(db: SQLiteDatabase, { score, box, dueAt }: Review): Promise<void> {
  await db.runAsync(
    `INSERT INTO checkout_reviews (score, box, due_at) VALUES (?, ?, ?)
     ON CONFLICT (score) DO UPDATE SET box = excluded.box, due_at = excluded.due_at`,
    score,
    box,
    dueAt,
  );
}

/** Dernier palier choisi, ou celui du niveau déclaré la première fois. */
export async function getCheckoutStep(db: SQLiteDatabase): Promise<Step> {
  return (await readSetting<Step>(db, 'checkout-step')) ?? START_STEPS[(await getProfile(db)).profile.level];
}

export async function saveCheckoutStep(db: SQLiteDatabase, step: Step): Promise<void> {
  await writeSetting(db, 'checkout-step', step);
}
