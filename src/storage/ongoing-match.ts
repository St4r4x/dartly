import type { SQLiteDatabase } from 'expo-sqlite';

import type { CricketOptions } from '@/domain/darts/cricket';
import type { MatchSetup } from '@/domain/darts/match';
import type { Dart } from '@/domain/darts/scoring';

import { deleteSetting, readSetting, writeSetting } from './settings';

/** Partie à plusieurs, enregistrée à chaque fléchette pour pouvoir être reprise. Il n'y en a qu'une à la fois. */
export type OngoingMatch = {
  game: 'x01' | 'cricket';
  /** Le propriétaire du téléphone en premier. */
  names: string[];
  setup: MatchSetup;
  start: number;
  cricket: CricketOptions;
  darts: readonly Dart[];
};

export function getOngoingMatch(db: SQLiteDatabase): Promise<OngoingMatch | null> {
  return readSetting<OngoingMatch>(db, 'ongoing-match');
}

export async function saveOngoingMatch(db: SQLiteDatabase, match: OngoingMatch): Promise<void> {
  await writeSetting(db, 'ongoing-match', match);
}

export async function clearOngoingMatch(db: SQLiteDatabase): Promise<void> {
  await deleteSetting(db, 'ongoing-match');
}
