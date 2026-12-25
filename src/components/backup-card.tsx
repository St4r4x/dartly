import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';

import { haptics } from '@/components/effects/haptics';
import { Button, Card, Text } from '@/components/ui';
import { useTexts } from '@/hooks/use-language';
import { pickFile, saveFile } from '@/services/files';
import {
  BackupError,
  type BackupSummary,
  createBackup,
  readBackup,
  restoreBackup,
} from '@/storage/backup';

type Found = { bytes: Uint8Array; summary: BackupSummary };

/** Sauvegarde et restauration des données. Restaurer demande confirmation, car tout est remplacé. */
export function BackupCard({ onRestored, restoreOnly }: { onRestored: () => void; restoreOnly?: boolean }) {
  const { backup, undo } = useTexts();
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
      setMessage(e instanceof BackupError ? backup.failures[e.reason] : backup.failed);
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
      setMessage(backup.saved);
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
        <Text variant="heading">{backup.replaceTitle}</Text>
        <Text>{backup.replaceText}</Text>
        <Text variant="strong">{backup.content(sessions, lastAt)}</Text>
        {message && <Text variant="strong">{message}</Text>}
        <Button kind="secondary" title={backup.replace} disabled={busy} onPress={() => restore(found)} />
        <Button kind="plain" title={undo} disabled={busy} onPress={() => setFound(null)} />
      </Card>
    );
  }

  return (
    <Card>
      <Text variant="heading">{backup.title}</Text>
      {!restoreOnly && (
        <>
          <Text variant="caption">{backup.text}</Text>
          <Button kind="secondary" title={backup.save} disabled={busy} onPress={save} />
        </>
      )}
      <Button kind={restoreOnly ? 'secondary' : 'plain'} title={backup.restore} disabled={busy} onPress={pick} />
      {message && (
        <Text variant="strong" accessibilityLiveRegion="polite">
          {message}
        </Text>
      )}
    </Card>
  );
}
