import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import type { Dart } from '@/domain/darts/scoring';
import { clearOngoingMatch, type OngoingMatch, saveOngoingMatch } from '@/storage/ongoing-match';

/** Fléchettes d'une partie à plusieurs, enregistrées à chaque lancer. */
export function useMatchDarts(match: OngoingMatch) {
  const db = useSQLiteContext();
  const [darts, setDarts] = useState(match.darts);

  useEffect(() => {
    // Rien de nouveau : une partie sans fléchette ne doit pas remplacer celle qui est en cours.
    if (darts === match.darts) return;
    const saved = darts.length > 0 ? saveOngoingMatch(db, { ...match, darts }) : clearOngoingMatch(db);
    // Sans gravité pour la partie affichée : la fléchette suivante réessaie.
    saved.catch((e) => console.warn('Saving the ongoing match failed', e));
  }, [db, match, darts]);

  return {
    darts,
    play: (dart: Dart) => setDarts((d) => [...d, dart]),
    undo: () => setDarts((d) => d.slice(0, -1)),
  };
}
