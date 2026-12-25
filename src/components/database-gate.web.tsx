import { openDatabaseAsync } from 'expo-sqlite';
import { type PropsWithChildren, useEffect, useState } from 'react';

import { DATABASE_NAME } from '@/storage/database';

/** Au-delà, un autre onglet a sans doute la base : mieux vaut le dire. */
const TRIES = 12;
const PAUSE_MS = 400;

/** Une seule page peut ouvrir la base. Après un rechargement, Safari met un instant à fermer la précédente. */
async function waitForDatabase(): Promise<void> {
  for (let i = 0; i < TRIES; i++) {
    try {
      return await (await openDatabaseAsync(DATABASE_NAME)).closeAsync();
    } catch {
      await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
    }
  }
}

/** N'affiche la suite qu'une fois la base libre. Si elle ne se libère pas, la suite donnera l'erreur. */
export function DatabaseGate({ children }: PropsWithChildren) {
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    waitForDatabase().then(() => setWaited(true));
  }, []);
  return waited ? children : null;
}
