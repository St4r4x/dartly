import type { SQLiteDatabase } from 'expo-sqlite';

import type { NewSession, Session } from '@/domain/darts/sessions';

import { clearOngoingMatch } from './ongoing-match';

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

export async function addSession(db: SQLiteDatabase, session: NewSession): Promise<void> {
  const drill = session.kind === 'drill' ? session : null;
  const x01 = session.kind === 'x01' ? session : null;
  const game = session.kind === 'drill' ? null : session;
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO sessions
         (kind, finished_at, duration_s, darts, plan_item_id,
          drill_id, hits, points, start, average, checkout_attempts, match_result)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
    );
    // La partie en cours vient d'être enregistrée : elle n'est plus à reprendre.
    if (game?.match) await clearOngoingMatch(db);
  });
}

/** Toutes les sessions, de la plus récente à la plus ancienne. */
export async function listSessions(db: SQLiteDatabase): Promise<Session[]> {
  const rows = await db.getAllAsync<Row>('SELECT * FROM sessions ORDER BY finished_at DESC, id DESC');
  return rows.map(toSession);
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
