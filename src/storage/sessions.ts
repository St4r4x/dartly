import type { SQLiteDatabase } from 'expo-sqlite';

import type { DrillProgress } from '@/domain/darts/drills';
import type { DrillLog, SessionLog } from '@/domain/darts/session-log';
import type { NewSession, Session } from '@/domain/darts/sessions';
import { drillRunId, x01RunId } from '@/domain/darts/solo-run';

import { clearOngoingMatch } from './ongoing-match';
import { removeRow, type Restore } from './removal';
import { clearSoloRun } from './solo-runs';

type Row = {
  id: number;
  kind: Session['kind'];
  finished_at: string;
  duration_s: number;
  darts: number;
  plan_item_id: string | null;
  drill_id: string | null;
  hits: number | null;
  points: number | null;
  start: number | null;
  average: number | null;
  checkout_attempts: number | null;
  match_result: string | null;
};

/** Tout sauf `log`, bien plus lourd et utile seulement sur la page d'une session. */
const COLUMNS = `id, kind, finished_at, duration_s, darts, plan_item_id,
  drill_id, hits, points, start, average, checkout_attempts, match_result`;

export async function addSession(db: SQLiteDatabase, session: NewSession, log: SessionLog | null): Promise<void> {
  const drill = session.kind === 'drill' ? session : null;
  const x01 = session.kind === 'x01' ? session : null;
  const game = session.kind === 'drill' ? null : session;
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO sessions
         (kind, finished_at, duration_s, darts, plan_item_id,
          drill_id, hits, points, start, average, checkout_attempts, match_result, log)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      session.kind,
      session.finishedAt,
      session.durationS,
      session.darts,
      session.planItemId,
      drill?.drillId ?? null,
      drill?.hits ?? null,
      drill?.points ?? null,
      x01?.start ?? null,
      game?.average ?? null,
      x01?.checkoutAttempts ?? null,
      game?.match ? JSON.stringify(game.match) : null,
      log && JSON.stringify(log),
    );
    // Ce qui était en cours vient d'être enregistré : ce n'est plus à reprendre.
    if (game?.match) await clearOngoingMatch(db);
    else if (x01) await clearSoloRun(db, x01RunId(x01.start));
    else if (drill) await clearSoloRun(db, drillRunId(drill.drillId));
  });
}

/** Toutes les sessions, de la plus récente à la plus ancienne. */
export async function listSessions(db: SQLiteDatabase): Promise<Session[]> {
  const rows = await db.getAllAsync<Row>(`SELECT ${COLUMNS} FROM sessions ORDER BY finished_at DESC, id DESC`);
  return rows.map(toSession);
}

/** Une session et son détail, null si elle n'existe plus. `log` est null pour les parties à plusieurs et les anciennes sessions. */
export async function getSession(
  db: SQLiteDatabase,
  id: number,
): Promise<{ session: Session; log: SessionLog | null } | null> {
  const row = await db.getFirstAsync<Row & { log: string | null }>(
    `SELECT ${COLUMNS}, log FROM sessions WHERE id = ?`,
    id,
  );
  return row && { session: toSession(row), log: row.log ? JSON.parse(row.log) : null };
}

/** Détail des exercices enregistrés, du plus récent au plus ancien. */
export async function listDrillLogs(db: SQLiteDatabase): Promise<DrillLog[]> {
  const rows = await db.getAllAsync<{ drill_id: string; log: string }>(
    "SELECT drill_id, log FROM sessions WHERE kind = 'drill' AND log IS NOT NULL ORDER BY finished_at DESC, id DESC",
  );
  return rows.map((row) => ({ drillId: row.drill_id, hits: JSON.parse(row.log) }));
}

/** Remplace le résultat d'un exercice après une correction. */
export async function correctDrillSession(
  db: SQLiteDatabase,
  id: number,
  hits: readonly number[],
  progress: DrillProgress,
): Promise<void> {
  await db.runAsync(
    'UPDATE sessions SET hits = ?, points = ?, log = ? WHERE id = ?',
    progress.hits,
    progress.points,
    JSON.stringify(hits),
    id,
  );
}

export function deleteSession(db: SQLiteDatabase, id: number): Promise<Restore> {
  return removeRow(db, 'sessions', id);
}

function toSession(row: Row): Session {
  const base = {
    id: row.id,
    finishedAt: row.finished_at,
    durationS: row.duration_s,
    darts: row.darts,
    planItemId: row.plan_item_id,
  };
  const match = row.match_result ? JSON.parse(row.match_result) : null;
  switch (row.kind) {
    case 'drill':
      return { ...base, kind: 'drill', drillId: row.drill_id!, hits: row.hits!, points: row.points };
    case 'x01':
      return {
        ...base,
        kind: 'x01',
        start: row.start!,
        average: row.average!,
        checkoutAttempts: row.checkout_attempts!,
        match,
      };
    case 'cricket':
      return { ...base, kind: 'cricket', average: row.average!, match };
  }
}
