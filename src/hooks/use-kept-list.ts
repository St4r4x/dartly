import { type SQLiteDatabase, useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

/**
 * Saisies d'une partie, enregistrées à chaque changement : quitter l'écran ou l'app ne perd rien.
 * `initial` et `keep` doivent être stables. `keep` reçoit une liste vide quand il n'y a plus rien à reprendre.
 */
export function useKeptList<T>(
  initial: readonly T[],
  keep: (db: SQLiteDatabase, list: readonly T[]) => Promise<void>,
): { list: readonly T[]; add: (item: T) => void; undo: () => void; cut: (length: number) => void } {
  const db = useSQLiteContext();
  const [list, setList] = useState(initial);

  useEffect(() => {
    // Rien de nouveau : une partie sans saisie ne doit pas remplacer celle qui est en cours.
    if (list === initial) return;
    // Sans gravité pour la partie affichée : la saisie suivante réessaie.
    keep(db, list).catch((e) => console.warn('Saving the current game failed', e));
  }, [db, initial, keep, list]);

  return {
    list,
    add: (item) => setList((l) => [...l, item]),
    undo: () => setList((l) => l.slice(0, -1)),
    /** Ne garde que le début. */
    cut: (length) => setList((l) => l.slice(0, length)),
  };
}
