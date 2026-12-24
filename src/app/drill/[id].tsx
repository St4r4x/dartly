import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Dartboard } from '@/components/dartboard';
import { KeepAwake } from '@/components/keep-awake';
import { Button, Card, Key, Screen, StatRow, Text } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { drillAim } from '@/domain/coaching/aims';
import { DARTS_PER_TARGET, type Drill, drillProgress, getDrill, targetLabel } from '@/domain/darts/drills';
import { percent } from '@/domain/format';
import { useQuery } from '@/hooks/use-query';
import { useSaveSession } from '@/hooks/use-save-session';
import { listSessions } from '@/storage/sessions';

export default function DrillScreen() {
  const { id, planItemId } = useLocalSearchParams<{ id: string; planItemId?: string }>();
  const drill = getDrill(id);
  if (!drill) {
    return (
      <Screen>
        <Text>Cet exercice n’existe pas.</Text>
      </Screen>
    );
  }
  return (
    <>
      <Stack.Screen options={{ title: drill.name }} />
      <DrillRunner drill={drill} planItemId={planItemId} />
    </>
  );
}

function DrillRunner({ drill, planItemId }: { drill: Drill; planItemId: string | undefined }) {
  const { width } = useWindowDimensions();
  const [hits, setHits] = useState<number[]>([]);
  const { save, saving } = useSaveSession(planItemId);

  const { data: sessions } = useQuery(listSessions);
  const aim = sessions ? drillAim(drill, sessions) : null;

  const progress = drillProgress(drill, hits);
  const undo = () => setHits((h) => h.slice(0, -1));

  if (!progress.target) {
    const out = progress.points !== null && progress.points <= 0;
    return (
      <Screen>
        <Card>
          <Text variant="title">{out ? 'Éliminé' : 'Exercice terminé'}</Text>
          <StatRow
            stats={[
              { label: 'Réussite', value: percent(progress.hits / progress.attempts) },
              { label: 'Touchées', value: `${progress.hits}/${progress.attempts}` },
              ...(progress.points === null ? [] : [{ label: 'Points', value: String(progress.points) }]),
            ]}
          />
          {aim !== null && (
            <Text>
              {progress.hits >= aim
                ? `Objectif atteint : tu visais ${aim}. La prochaine fois, la barre montera.`
                : `Tu visais ${aim}. Il t’en manque ${aim - progress.hits}.`}
            </Text>
          )}
        </Card>
        <Button
          title="Enregistrer"
          disabled={saving}
          onPress={() =>
            save({
              kind: 'drill',
              drillId: drill.id,
              darts: progress.attempts,
              hits: progress.hits,
              points: progress.points,
            })
          }
        />
        <Button kind="plain" title="Corriger la dernière volée" onPress={undo} disabled={saving} />
      </Screen>
    );
  }

  return (
    <Screen>
      <KeepAwake />
      {hits.length === 0 && (
        <Text color="textSecondary">
          {drill.howTo}
          {aim !== null &&
            ` Vise ${aim} sur ${drill.targets.length * DARTS_PER_TARGET} : un peu mieux que d’habitude.`}
        </Text>
      )}
      <View style={styles.board}>
        <Dartboard target={progress.target} size={Math.min(width - 2 * Spacing.lg, 300)} />
        <Text variant="display">{targetLabel(progress.target)}</Text>
        <Text color="textSecondary">
          Volée {progress.index + 1} sur {drill.targets.length}
          {progress.points !== null && `, ${progress.points} points`}
        </Text>
        {aim !== null && (
          <Text color={progress.hits >= aim ? 'accent' : 'textSecondary'}>
            {progress.hits} sur les {aim} visées
          </Text>
        )}
      </View>
      <Text variant="strong" style={styles.question}>
        Combien de fléchettes touchées ?
      </Text>
      <View style={styles.row}>
        {[0, 1, 2, 3].map((n) => (
          <Key key={n} size="large" label={String(n)} onPress={() => setHits((h) => [...h, n])} />
        ))}
      </View>
      <Button kind="plain" title="Annuler la dernière volée" onPress={undo} disabled={hits.length === 0} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  board: { alignItems: 'center' },
  question: { textAlign: 'center' },
  row: { flexDirection: 'row', gap: Spacing.sm },
});
