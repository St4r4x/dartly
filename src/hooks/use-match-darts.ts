import type { SQLiteDatabase } from 'expo-sqlite';
import { useCallback } from 'react';

import type { Dart } from '@/domain/darts/scoring';
import { clearOngoingMatch, type OngoingMatch, saveOngoingMatch } from '@/storage/ongoing-match';

import { useKeptList } from './use-kept-list';

/** Fléchettes d'une partie à plusieurs, enregistrées à chaque lancer. */
export function useMatchDarts(match: OngoingMatch) {
  const { list, add, undo } = useKeptList<Dart>(
    match.darts,
    useCallback(
      (db: SQLiteDatabase, darts: readonly Dart[]) =>
        darts.length > 0 ? saveOngoingMatch(db, { ...match, darts }) : clearOngoingMatch(db),
      [match],
    ),
  );
  return { darts: list, play: add, undo };
}
