import type { SQLiteDatabase } from 'expo-sqlite';

export const DATABASE_NAME = 'dartly.db';

/** Chaque entrée fait passer la base à la version suivante. Ne jamais modifier une entrée publiée. */
const MIGRATIONS = [
  `
  CREATE TABLE settings (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );
  CREATE TABLE sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kind TEXT NOT NULL CHECK (kind IN ('drill', 'x01')),
    finished_at TEXT NOT NULL,
    duration_s INTEGER NOT NULL,
    darts INTEGER NOT NULL,
    plan_item_id TEXT,
    drill_id TEXT,
    hits INTEGER,
    points INTEGER,
    start INTEGER,
    average REAL,
    checkout_attempts INTEGER
  );
  CREATE INDEX sessions_by_date ON sessions (finished_at DESC);
  CREATE TABLE throw_analyses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT NOT NULL,
    plan_item_id TEXT,
    analysis TEXT NOT NULL,
    coaching TEXT
  );
  CREATE TABLE plans (
    week_start TEXT PRIMARY KEY NOT NULL,
    plan TEXT NOT NULL
  );
  `,
  // Partie à plusieurs : joueurs, manches et moyennes en JSON.
  'ALTER TABLE sessions ADD COLUMN match_result TEXT',
  // Cricket. SQLite ne sait pas modifier une contrainte CHECK : la table est reconstruite à l'identique.
  `
  CREATE TABLE sessions_new (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kind TEXT NOT NULL CHECK (kind IN ('drill', 'x01', 'cricket')),
    finished_at TEXT NOT NULL,
    duration_s INTEGER NOT NULL,
    darts INTEGER NOT NULL,
    plan_item_id TEXT,
    drill_id TEXT,
    hits INTEGER,
    points INTEGER,
    start INTEGER,
    average REAL,
    checkout_attempts INTEGER,
    match_result TEXT
  );
  INSERT INTO sessions_new SELECT * FROM sessions;
  DROP TABLE sessions;
  ALTER TABLE sessions_new RENAME TO sessions;
  CREATE INDEX sessions_by_date ON sessions (finished_at DESC);
  `,
  // Entraînement aux finitions : ce que le joueur connaît, sortie par sortie.
  `
  CREATE TABLE checkout_reviews (
    score INTEGER PRIMARY KEY NOT NULL,
    box INTEGER NOT NULL,
    due_at TEXT NOT NULL
  );
  `,
  // Détail d'une session en JSON : touches par volée d'un exercice, ou fléchettes d'une partie en solo.
  'ALTER TABLE sessions ADD COLUMN log TEXT',
];

/** Version de la base que cette app sait lire. */
export const DATABASE_VERSION = MIGRATIONS.length;

export async function migrate(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  for (let version = row?.user_version ?? 0; version < MIGRATIONS.length; version++) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(MIGRATIONS[version]);
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
  }
}
