import { useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';

import type { SessionLog } from '@/domain/darts/session-log';
import type { CricketSession, DrillSession, X01Session } from '@/domain/darts/sessions';
import { notify } from '@/services/notify';
import { addSession } from '@/storage/sessions';

import { useTexts } from './use-language';

type Managed = 'id' | 'finishedAt' | 'durationS' | 'planItemId';
type Result = Omit<DrillSession, Managed> | Omit<X01Session, Managed> | Omit<CricketSession, Managed>;
type Options = { log?: SessionLog; onSaved?: (() => void) | undefined };

/** Chronomètre la session depuis l'ouverture de l'écran, puis l'enregistre. Sans `onSaved`, revient en arrière. */
export function useSaveSession(planItemId: string | null) {
  const t = useTexts();
  const db = useSQLiteContext();
  const router = useRouter();
  const [startedAt] = useState(() => Date.now());
  const [saving, setSaving] = useState(false);

  const save = async (result: Result, { log, onSaved = () => router.back() }: Options = {}) => {
    setSaving(true);
    const now = Date.now();
    try {
      await addSession(
        db,
        {
          ...result,
          finishedAt: new Date(now).toISOString(),
          durationS: Math.round((now - startedAt) / 1000),
          planItemId,
        },
        log ?? null,
      );
      onSaved();
    } catch (error) {
      console.error('Saving the session failed', error);
      setSaving(false);
      notify(t.notSaved, t.save.failed);
    }
  };
  return { save, saving };
}
