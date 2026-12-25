import type { SQLiteDatabase } from 'expo-sqlite';
import { useCallback } from 'react';

import { nextInSession, type PlanItem } from '@/domain/coaching/plan';
import { getCurrentPlan, listDoneItemIds } from '@/storage/plans';

import { useQuery } from './use-query';

/** Élément du programme à enchaîner après `planItemId`, null s'il n'y en a pas. */
export function useNextItem(planItemId: string | null): PlanItem | null {
  const { data } = useQuery(
    useCallback(
      async (db: SQLiteDatabase) =>
        planItemId ? nextInSession(await getCurrentPlan(db), await listDoneItemIds(db), planItemId) : null,
      [planItemId],
    ),
  );
  return data ?? null;
}
