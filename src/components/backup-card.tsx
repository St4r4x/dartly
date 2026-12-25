import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';

import { haptics } from '@/components/effects/haptics';
import { Button, Card, Text } from '@/components/ui';
import { plural, shortDate } from '@/domain/format';
import { pickFile, saveFile } from '@/services/files';
import {
  BACKUP_FAILURE_TEXT,
  BackupError,
  type BackupSummary,
  createBackup,
  readBackup,
  restoreBackup,
} from '@/storage/backup';

type Found = { bytes: Uint8Array; summary: BackupSummary };

/** Sauvegarde et restauration des données. Restaurer demande confirmation, car tout est remplacé. */
export function BackupCard({ onRestored, restoreOnly }: { onRestored: () => void; restoreOnly?: boolean }) {
  const db = useSQLiteContext();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [found, setFound] = useState<Found | null>(null);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setMessage(null);
    try {
      await action();
    } catch (e) {
      haptics.fail();
      setMessage(e instanceof BackupError ? BACKUP_FAILURE_TEXT[e.reason] : 'Ça n’a pas marché. Réessaie.');
    } finally {
      setBusy(false);
    }
  };

  const save = () =>
    run(async () => {
      const bytes = await createBackup(db);
      const day = new Date().toLocaleDateString('sv-SE');
      if (!(await saveFile(`dartly-${day}.db`, bytes))) return;
      haptics.success();
      setMessage('Sauvegarde enregistrée.');
    });

  const pick = () =>
    run(async () => {
      const bytes = await pickFile();
      if (bytes) setFound({ bytes, summary: await readBackup(bytes) });
    });

  const restore = ({ bytes }: Found) =>
    run(async () => {
      await restoreBackup(db, bytes);
      haptics.success();
      onRestored();
    });

  if (found) {
    const { sessions, lastAt } = found.summary;
    return (
      <Card tone="red">
        <Text variant="heading">Remplacer tes données ?</Text>
        <Text>Tout ce qui est sur ce téléphone sera remplacé par la sauvegarde.</Text>
        <Text variant="strong">
          {plural(sessions, 'partie ou exercice', 'parties et exercices')}
          {lastAt && `, jusqu’au ${shortDate(lastAt)}`}
        </Text>
        {message && <Text variant="strong">{message}</Text>}
        <Button kind="secondary" title="Remplacer mes données" disabled={busy} onPress={() => restore(found)} />
        <Button kind="plain" title="Annuler" disabled={busy} onPress={() => setFound(null)} />
      </Card>
    );
  }

  return (
    <Card>
      <Text variant="heading">Sauvegarde</Text>
      {!restoreOnly && (
        <>
          <Text variant="caption">
            Un fichier avec tes parties, tes exercices, ton objectif et ton programme. Tes analyses vidéo n’y sont pas :
            elles restent sur ce téléphone.
          </Text>
          <Button kind="secondary" title="Sauvegarder mes données" disabled={busy} onPress={save} />
        </>
      )}
      <Button kind={restoreOnly ? 'secondary' : 'plain'} title="Restaurer une sauvegarde" disabled={busy} onPress={pick} />
      {message && (
        <Text variant="strong" accessibilityLiveRegion="polite">
          {message}
        </Text>
      )}
    </Card>
  );
}
