import type { SQLiteDatabase } from 'expo-sqlite';

import { generatePlan, keepStarted, type Plan, weekStartOf } from '@/domain/coaching/plan';
import { skillStats } from '@/domain/darts/sessions';

import { getGoal } from './goal';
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

/** Refait toute la semaine à partir du profil, de l'objectif et des derniers résultats. */
export async function rebuildCurrentPlan(db: SQLiteDatabase): Promise<Plan> {
  return savePlan(db, await newPlan(db));
}

/** Adapte la semaine à un nouveau profil ou à un nouvel objectif, sans toucher aux séances commencées. */
export async function refreshCurrentPlan(db: SQLiteDatabase): Promise<Plan> {
  const [plan, done] = [await getCurrentPlan(db), await listDoneItemIds(db)];
  return savePlan(db, keepStarted(plan, await newPlan(db), done));
}

async function newPlan(db: SQLiteDatabase): Promise<Plan> {
  const [{ profile }, goal, sessions] = [await getProfile(db), await getGoal(db), await listSessions(db)];
  const now = new Date();
  return generatePlan({
    stats: skillStats(sessions),
    goal,
    level: profile.level,
    sessionsPerWeek: profile.sessionsPerWeek,
    weekStart: weekStartOf(now),
    planId: now.getTime().toString(36),
  });
}

async function savePlan(db: SQLiteDatabase, plan: Plan): Promise<Plan> {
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
