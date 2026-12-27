import type { SQLiteBindValue, SQLiteDatabase } from 'expo-sqlite';

/** Remet en place ce qui vient d'être retiré. */
export type Restore = () => Promise<void>;

/** Supprime une ligne et renvoie de quoi la remettre à l'identique. */
export async function removeRow(db: SQLiteDatabase, table: 'sessions' | 'throw_analyses', id: number): Promise<Restore> {
  const row = await db.getFirstAsync<Record<string, SQLiteBindValue>>(`SELECT * FROM ${table} WHERE id = ?`, id);
  await db.runAsync(`DELETE FROM ${table} WHERE id = ?`, id);
  return async () => {
    if (!row) return;
    const columns = Object.keys(row);
    await db.runAsync(
      // Les identifiants ne resservent jamais : le sien est encore libre.
      `INSERT OR IGNORE INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
      Object.values(row),
    );
  };
}
