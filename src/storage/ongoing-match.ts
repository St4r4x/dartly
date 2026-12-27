import type { SQLiteDatabase } from 'expo-sqlite';

import type { CricketOptions } from '@/domain/darts/cricket';
import type { MatchSetup, Teams } from '@/domain/darts/match';
import type { Dart } from '@/domain/darts/scoring';

import type { Restore } from './removal';
import { deleteSetting, readSetting, writeSetting } from './settings';

/** Partie à plusieurs, enregistrée à chaque fléchette pour pouvoir être reprise. Il n'y en a qu'une à la fois. */
export type OngoingMatch = {
  game: 'x01' | 'cricket';
  /** Le propriétaire du téléphone en premier, puis équipe par équipe. */
  names: string[];
  /** Absent des parties commencées avant les équipes. */
  teams?: Teams;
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

export async function dropOngoingMatch(db: SQLiteDatabase, match: OngoingMatch): Promise<Restore> {
  await clearOngoingMatch(db);
  return () => saveOngoingMatch(db, match);
}

export async function clearOngoingMatch(db: SQLiteDatabase): Promise<void> {
  await deleteSetting(db, 'ongoing-match');
}
