import type { SQLiteDatabase } from 'expo-sqlite';
import { useCallback } from 'react';

import type { Dart } from '@/domain/darts/scoring';
import { lengthWithoutLastVisit } from '@/domain/darts/undo';
import { clearOngoingMatch, type OngoingMatch, saveOngoingMatch } from '@/storage/ongoing-match';

import { useKeptList } from './use-kept-list';

/** Fléchettes d'une partie à plusieurs, enregistrées à chaque lancer. `isMidVisit` dit si une volée est entamée. */
export function useMatchDarts(match: OngoingMatch, isMidVisit: (darts: readonly Dart[]) => boolean) {
  const { list, add, undo, cut } = useKeptList<Dart>(
    match.darts,
    useCallback(
      (db: SQLiteDatabase, darts: readonly Dart[]) =>
        darts.length > 0 ? saveOngoingMatch(db, { ...match, darts }) : clearOngoingMatch(db),
      [match],
    ),
  );
  return { darts: list, play: add, undo, undoVisit: () => cut(lengthWithoutLastVisit(list, isMidVisit)) };
}
