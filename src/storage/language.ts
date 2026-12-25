import type { SQLiteDatabase } from 'expo-sqlite';

import type { Language } from '@/domain/i18n';

import { readSetting, writeSetting } from './settings';

/** Langue choisie par le joueur, null s'il suit celle de son téléphone. */
export const getLanguage = (db: SQLiteDatabase): Promise<Language | null> => readSetting<Language>(db, 'language');

export const saveLanguage = (db: SQLiteDatabase, language: Language): Promise<void> =>
  writeSetting(db, 'language', language);
