import { backupDatabaseAsync, deserializeDatabaseAsync, openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import { DATABASE_VERSION, migrate } from './database';

export type BackupFailure = 'not-a-backup' | 'too-recent';

export const BACKUP_FAILURE_TEXT: Record<BackupFailure, string> = {
  'not-a-backup': 'Ce fichier n’est pas une sauvegarde Dartly.',
  'too-recent': 'Cette sauvegarde vient d’une version plus récente. Mets l’app à jour, puis réessaie.',
};

export class BackupError extends Error {
  constructor(readonly reason: BackupFailure) {
    super(reason);
  }
}

export type BackupSummary = {
  sessions: number;
  /** Date de la dernière partie ou du dernier exercice, null sans historique. */
  lastAt: string | null;
};

/** Copie une base en mémoire. Celle que donne `deserializeDatabaseAsync` ne peut pas grandir partout. */
async function copyInMemory(sourceDatabase: SQLiteDatabase): Promise<SQLiteDatabase> {
  const copy = await openDatabaseAsync(':memory:', { useNewConnection: true });
  await backupDatabaseAsync({ sourceDatabase, destDatabase: copy });
  return copy;
}

/** Copie de la base, sans les analyses vidéo : elles contiennent des poses, qui ne quittent jamais le téléphone. */
export async function createBackup(db: SQLiteDatabase): Promise<Uint8Array> {
  const copy = await copyInMemory(db);
  try {
    // VACUUM réécrit la base : sans lui, les poses effacées resteraient lisibles dans le fichier.
    await copy.execAsync('DELETE FROM throw_analyses; VACUUM;');
    return await copy.serializeAsync();
  } finally {
    await copy.closeAsync();
  }
}

/** Ouvre une sauvegarde à part et la met au niveau de cette app. */
async function open(bytes: Uint8Array): Promise<{ copy: SQLiteDatabase; summary: BackupSummary }> {
  const file = await deserializeDatabaseAsync(bytes).catch(() => null);
  if (!file) throw new BackupError('not-a-backup');
  try {
    // Un fichier quelconque échoue ici : SQLite ne lit son contenu qu'à la première requête.
    const row = await file.getFirstAsync<{ user_version: number }>('PRAGMA user_version').catch(() => null);
    if (!row?.user_version) throw new BackupError('not-a-backup');
    if (row.user_version > DATABASE_VERSION) throw new BackupError('too-recent');

    const copy = await copyInMemory(file);
    try {
      await migrate(copy);
      const summary = await copy.getFirstAsync<BackupSummary>(
        'SELECT count(*) AS sessions, max(finished_at) AS lastAt FROM sessions',
      );
      return { copy, summary: summary! };
    } catch {
      // Une base SQLite, mais pas celle de Dartly.
      await copy.closeAsync();
      throw new BackupError('not-a-backup');
    }
  } finally {
    await file.closeAsync();
  }
}

/** Vérifie une sauvegarde et dit ce qu'elle contient, sans toucher aux données en place. */
export async function readBackup(bytes: Uint8Array): Promise<BackupSummary> {
  const { copy, summary } = await open(bytes);
  await copy.closeAsync();
  return summary;
}

/** Remplace toutes les données par celles de la sauvegarde. */
export async function restoreBackup(db: SQLiteDatabase, bytes: Uint8Array): Promise<void> {
  const { copy } = await open(bytes);
  try {
    await backupDatabaseAsync({ sourceDatabase: copy, destDatabase: db });
  } finally {
    await copy.closeAsync();
  }
}
