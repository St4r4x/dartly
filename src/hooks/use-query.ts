import { type SQLiteDatabase, useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { useOnVisible } from './use-on-visible';

/**
 * Lit la base et relit à chaque retour sur l'écran ou dans l'app.
 * `query` doit être stable : une fonction de module, ou un `useCallback`.
 */
export function useQuery<T>(query: (db: SQLiteDatabase) => Promise<T>): {
  data: T | undefined;
  reload: () => Promise<void>;
} {
  const db = useSQLiteContext();
  const [data, setData] = useState<T>();
  const [error, setError] = useState<unknown>();
  // Rattrapé par `ScreenError`.
  if (error) throw error;

  const reload = useCallback(async () => {
    try {
      setData(await query(db));
    } catch (e) {
      setError(e);
    }
  }, [db, query]);

  useOnVisible(reload);

  return { data, reload };
}
