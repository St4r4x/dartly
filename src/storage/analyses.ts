import type { SQLiteDatabase } from 'expo-sqlite';

import type { ThrowCoaching } from '@/domain/coaching/contract';
import type { ThrowAnalysis } from '@/domain/throw/types';

import { removeRow, type Restore } from './removal';

export type StoredAnalysis = {
  id: number;
  createdAt: string;
  analysis: ThrowAnalysis;
  coaching: ThrowCoaching | null;
};

export type AnalysisSummary = {
  id: number;
  createdAt: string;
  throwCount: number;
  /** Note de régularité, null avec un seul lancer. */
  score: number | null;
};

export async function addAnalysis(
  db: SQLiteDatabase,
  analysis: ThrowAnalysis,
  planItemId: string | null,
): Promise<number> {
  const { lastInsertRowId } = await db.runAsync(
    'INSERT INTO throw_analyses (created_at, plan_item_id, analysis) VALUES (?, ?, ?)',
    new Date().toISOString(),
    planItemId,
    JSON.stringify(analysis),
  );
  return lastInsertRowId;
}

export async function getAnalysis(db: SQLiteDatabase, id: number): Promise<StoredAnalysis | null> {
  const row = await db.getFirstAsync<{
    id: number;
    created_at: string;
    analysis: string;
    coaching: string | null;
  }>('SELECT id, created_at, analysis, coaching FROM throw_analyses WHERE id = ?', id);
  return (
    row && {
      id: row.id,
      createdAt: row.created_at,
      analysis: JSON.parse(row.analysis),
      coaching: row.coaching === null ? null : JSON.parse(row.coaching),
    }
  );
}

/** Résumés seulement : les poses complètes sont volumineuses. */
export async function listAnalyses(db: SQLiteDatabase): Promise<AnalysisSummary[]> {
  return db.getAllAsync<AnalysisSummary>(
    `SELECT id,
            created_at AS createdAt,
            json_array_length(analysis, '$.throws') AS throwCount,
            json_extract(analysis, '$.consistency.score') AS score
     FROM throw_analyses
     ORDER BY created_at DESC, id DESC`,
  );
}

export function deleteAnalysis(db: SQLiteDatabase, id: number): Promise<Restore> {
  return removeRow(db, 'throw_analyses', id);
}

export async function saveCoaching(db: SQLiteDatabase, id: number, coaching: ThrowCoaching): Promise<void> {
  await db.runAsync('UPDATE throw_analyses SET coaching = ? WHERE id = ?', JSON.stringify(coaching), id);
}
