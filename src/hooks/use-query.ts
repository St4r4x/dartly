import { useFocusEffect } from 'expo-router';
import { type SQLiteDatabase, useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

/**
 * Lit la base et relit à chaque retour sur l'écran.
 * `query` doit être stable : une fonction de module, ou un `useCallback`.
 */
export function useQuery<T>(query: (db: SQLiteDatabase) => Promise<T>): {
  data: T | undefined;
  reload: () => Promise<void>;
} {
  const db = useSQLiteContext();
  const [data, setData] = useState<T>();
  const [error, setError] = useState<unknown>();
  // Laisse l'écran d'erreur d'expo-router s'afficher.
  if (error) throw error;

  const reload = useCallback(async () => {
    try {
      setData(await query(db));
    } catch (e) {
      setError(e);
    }
  }, [db, query]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { data, reload };
}
