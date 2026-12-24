import type { SQLiteDatabase } from 'expo-sqlite';

import { generatePlan, isOutdated, keepStarted, type Plan, weekStartOf } from '@/domain/coaching/plan';
import { skillForms } from '@/domain/coaching/steps';

import { getGoal } from './goal';
import { getProfile } from './profile';
import { listSessions } from './sessions';

/** Programme de la semaine en cours, créé à la première demande et adapté dès que le joueur change de palier. */
export async function getCurrentPlan(db: SQLiteDatabase): Promise<Plan> {
  const [plan, { profile }, sessions] = [await readCurrentPlan(db), await getProfile(db), await listSessions(db)];
  if (!plan) return rebuildCurrentPlan(db);
  return isOutdated(plan, skillForms(sessions, profile.level)) ? adapt(db, plan) : plan;
}

async function readCurrentPlan(db: SQLiteDatabase): Promise<Plan | null> {
  const row = await db.getFirstAsync<{ plan: string }>(
    'SELECT plan FROM plans WHERE week_start = ?',
    weekStartOf(new Date()),
  );
  return row && JSON.parse(row.plan);
}

/** Refait toute la semaine à partir du profil, de l'objectif et des derniers résultats. */
export async function rebuildCurrentPlan(db: SQLiteDatabase): Promise<Plan> {
  return savePlan(db, await newPlan(db));
}

/** Adapte la semaine à un nouveau profil ou à un nouvel objectif, sans toucher aux séances commencées. */
export async function refreshCurrentPlan(db: SQLiteDatabase): Promise<Plan> {
  const plan = await readCurrentPlan(db);
  return plan ? adapt(db, plan) : rebuildCurrentPlan(db);
}

async function adapt(db: SQLiteDatabase, plan: Plan): Promise<Plan> {
  return savePlan(db, keepStarted(plan, await newPlan(db), await listDoneItemIds(db)));
}

async function newPlan(db: SQLiteDatabase): Promise<Plan> {
  const [{ profile }, goal, sessions] = [await getProfile(db), await getGoal(db), await listSessions(db)];
  const now = new Date();
  return generatePlan({
    forms: skillForms(sessions, profile.level),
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
