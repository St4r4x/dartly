import { useSQLiteContext } from 'expo-sqlite';
import { type ReactNode, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Screen, Text } from '@/components/ui';
import type { Tone } from '@/constants/theme';
import { describeSoloRun, type SoloRun } from '@/domain/darts/solo-run';
import { useTexts } from '@/hooks/use-language';
import { clearSoloRun, getSoloRun } from '@/storage/solo-runs';

type Props = {
  id: string;
  /** Élément du programme d'où vient le joueur. */
  planItemId: string | undefined;
  tone: Tone;
  children: (run: SoloRun) => ReactNode;
};

/** Ouvre une partie en solo ou un exercice. S'il a été laissé en plan, propose d'abord de le reprendre. */
export function SoloGate({ id, planItemId, tone, children }: Props) {
  const t = useTexts();
  const db = useSQLiteContext();
  const [run, setRun] = useState<SoloRun | null>(null);
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    const fresh = { id, planItemId: planItemId ?? null, entries: [] };
    getSoloRun(db, id)
      .catch((e) => {
        console.warn('Reading the current game failed', e);
        return null;
      })
      .then((found) => {
        // Repris depuis « Jouer », il compte toujours pour le programme où il a commencé.
        setRun(found ? { ...found, planItemId: planItemId ?? found.planItemId } : fresh);
        setOpened(!found);
      });
  }, [db, id, planItemId]);

  if (!run) return <Screen tone={tone} />;
  const info = opened ? null : describeSoloRun(run, t);
  // Fini mais pas enregistré : l'écran de fin s'affiche tout de suite.
  if (!info || info.finished) return children(run);

  return (
    <Screen
      tone={tone}
      hero={
        <>
          <Text variant="title">{t.solo.question(info.title)}</Text>
          <View style={styles.reading} accessible>
            <Text variant="display">{info.value}</Text>
            <Text color="textSecondary" style={styles.caption}>
              {info.caption}
            </Text>
          </View>
          <Button title={t.resume} onPress={() => setOpened(true)} />
        </>
      }>
      <Button
        kind="plain"
        title={t.solo.restart}
        onPress={() => {
          clearSoloRun(db, id).catch((e) => console.warn('Clearing the current game failed', e));
          setRun({ id, planItemId: planItemId ?? null, entries: [] });
          setOpened(true);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  reading: { flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  caption: { flex: 1 },
});
