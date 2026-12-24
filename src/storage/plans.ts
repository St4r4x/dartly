import type { SQLiteDatabase } from 'expo-sqlite';

import { generatePlan, type Plan, weekStartOf } from '@/domain/coaching/plan';
import { skillStats } from '@/domain/darts/sessions';

import { getProfile } from './profile';
import { listSessions } from './sessions';

/** Programme de la semaine en cours, créé à la première demande. */
export async function getCurrentPlan(db: SQLiteDatabase): Promise<Plan> {
  const row = await db.getFirstAsync<{ plan: string }>(
    'SELECT plan FROM plans WHERE week_start = ?',
    weekStartOf(new Date()),
  );
  return row ? JSON.parse(row.plan) : rebuildCurrentPlan(db);
}

/** Refait la semaine à partir du profil et des derniers résultats. */
export async function rebuildCurrentPlan(db: SQLiteDatabase): Promise<Plan> {
  const [{ profile }, sessions] = [await getProfile(db), await listSessions(db)];
  const now = new Date();
  const plan = generatePlan({
    stats: skillStats(sessions),
    level: profile.level,
    sessionsPerWeek: profile.sessionsPerWeek,
    weekStart: weekStartOf(now),
    planId: now.getTime().toString(36),
  });
  await db.runAsync(
    'INSERT INTO plans (week_start, plan) VALUES (?, ?) ON CONFLICT (week_start) DO UPDATE SET plan = excluded.plan',
    plan.weekStart,
    JSON.stringify(plan),
  );
  return plan;
}

/** Éléments du programme déjà faits, toutes semaines confondues. */
export async function listDoneItemIds(db: SQLiteDatabase): Promise<Set<string>> {
  const rows = await db.getAllAsync<{ id: string }>(
    `SELECT plan_item_id AS id FROM sessions WHERE plan_item_id IS NOT NULL
     UNION
     SELECT plan_item_id AS id FROM throw_analyses WHERE plan_item_id IS NOT NULL`,
  );
  return new Set(rows.map((r) => r.id));
}
